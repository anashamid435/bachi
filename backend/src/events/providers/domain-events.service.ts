import { randomUUID } from 'node:crypto';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import type { Queue } from 'bullmq';
import { withTimeout } from '@/common/helpers/with-timeout.helper';
import { DOMAIN_EVENTS_QUEUE } from '@/queue/queue.constants';
import type { DomainEventEnvelope } from '../domain-event.envelope';
import {
  DOMAIN_EVENTS,
  DomainEventName,
  DomainEventPayloads,
  isDomainEventName,
} from '../domain-event.registry';
import {
  EVENT_JOB_OPTIONS,
  QUEUE_ANSWER_TIMEOUT_MS,
} from '../events.constants';
import { DomainEventDispatcher } from './domain-event.dispatcher';

export interface PublishOptions {
  /** Who caused the event, when someone did. */
  actorId?: string | null;
}

/**
 * Publishes domain events. Call it after the transaction commits. It never
 * throws: an invalid payload is logged and gives `null`, and if Redis does not
 * take the job within 2 s the handlers run in this process instead.
 */
@Injectable()
export class DomainEventsService {
  private readonly logger = new Logger('DomainEvents');

  constructor(
    @InjectQueue(DOMAIN_EVENTS_QUEUE) private readonly queue: Queue,
    private readonly dispatcher: DomainEventDispatcher,
  ) {}

  async publish<N extends DomainEventName>(
    name: N,
    payload: DomainEventPayloads[N],
    options: PublishOptions = {},
  ): Promise<DomainEventEnvelope<N> | null> {
    try {
      const envelope = this.envelopeOf(name, payload, options.actorId ?? null);
      if (envelope) await this.deliver(envelope, envelope.id);
      return envelope;
    } catch (error) {
      this.logger.error(
        `Publishing ${String(name)} failed`,
        error instanceof Error ? error.stack : String(error),
      );
      return null;
    }
  }

  /**
   * Queues an already published event again as a separate job, the way a
   * broker redelivers one. Test tools only (`/dev/core-check/event`).
   */
  async redeliver(
    envelope: DomainEventEnvelope,
    delivery: number,
  ): Promise<void> {
    await this.deliver(envelope, `${envelope.id}-${delivery}`);
  }

  private envelopeOf<N extends DomainEventName>(
    name: N,
    payload: DomainEventPayloads[N],
    actorId: string | null,
  ): DomainEventEnvelope<N> | null {
    if (!isDomainEventName(name)) {
      this.logger.error(`Unknown event "${String(name)}" not published`);
      return null;
    }
    const definition = DOMAIN_EVENTS[name];
    const { error } = definition.schema.validate(payload, { convert: false });
    if (error) {
      this.logger.error(`${name} not published: ${error.message}`);
      return null;
    }
    return {
      id: randomUUID(),
      name,
      version: definition.version,
      occurredAt: new Date().toISOString(),
      actorId,
      payload,
    };
  }

  private async deliver(
    envelope: DomainEventEnvelope,
    jobId: string,
  ): Promise<void> {
    try {
      await withTimeout(
        this.queue.add(envelope.name, envelope, {
          ...EVENT_JOB_OPTIONS,
          jobId,
        }),
        QUEUE_ANSWER_TIMEOUT_MS,
        'Queueing a domain event',
      );
    } catch (error) {
      this.logger.warn(
        `${envelope.name} ${envelope.id} handled in-process: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      await this.dispatcher.dispatch(envelope).catch((dispatchError) => {
        this.logger.error(
          `In-process handling of ${envelope.id} failed`,
          dispatchError instanceof Error
            ? dispatchError.stack
            : String(dispatchError),
        );
      });
    }
  }
}
