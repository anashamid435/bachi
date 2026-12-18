import { Injectable, Logger } from '@nestjs/common';
import type { DomainEventEnvelope } from '../domain-event.envelope';
import type { DomainEventName } from '../domain-event.registry';
import { IdempotencyService } from './idempotency.service';

export type DomainEventHandler<N extends DomainEventName = DomainEventName> = (
  event: DomainEventEnvelope<N>,
) => Promise<void>;

interface Registration {
  name: DomainEventName | '*';
  handlerId: string;
  handler: DomainEventHandler<any>;
}

/**
 * Hands each event to the handlers registered for it. Register from a
 * provider's `onModuleInit`; `handlerId` must never change, because the
 * once-per-handler record is keyed on it.
 */
@Injectable()
export class DomainEventDispatcher {
  private readonly logger = new Logger('DomainEvents');
  private readonly registrations: Registration[] = [];

  constructor(private readonly claims: IdempotencyService) {}

  register<N extends DomainEventName>(
    name: N | '*',
    handlerId: string,
    handler: DomainEventHandler<N>,
  ): void {
    const taken = this.registrations.some(
      (r) => r.name === name && r.handlerId === handlerId,
    );
    if (taken) {
      throw new Error(
        `Event handler "${handlerId}" is registered twice for ${name}`,
      );
    }
    this.registrations.push({ name, handlerId, handler });
  }

  /**
   * Runs every handler of the event that has not run yet. Throws if any
   * failed, so the job is retried; handlers that finished are skipped then.
   */
  async dispatch(envelope: DomainEventEnvelope): Promise<void> {
    const failed: string[] = [];
    for (const registration of this.handlersOf(envelope.name)) {
      const ok = await this.runOnce(envelope, registration);
      if (!ok) failed.push(registration.handlerId);
    }
    if (failed.length) {
      throw new Error(
        `${envelope.name} ${envelope.id}: ${failed.join(', ')} did not finish`,
      );
    }
  }

  private handlersOf(name: DomainEventName): Registration[] {
    return this.registrations.filter((r) => r.name === '*' || r.name === name);
  }

  private async runOnce(
    envelope: DomainEventEnvelope,
    { handlerId, handler }: Registration,
  ): Promise<boolean> {
    const claim = await this.claims.claim(envelope.id, handlerId);
    if (claim === 'done') return true;
    if (claim === 'busy') {
      this.logger.warn(
        `${handlerId} is still running ${envelope.id} elsewhere`,
      );
      return false;
    }
    try {
      await handler(envelope);
      await this.claims.markDone(envelope.id, handlerId);
      return true;
    } catch (error) {
      await this.claims.release(envelope.id, handlerId);
      this.logger.error(
        `${handlerId} failed on ${envelope.name} ${envelope.id}`,
        error instanceof Error ? error.stack : String(error),
      );
      return false;
    }
  }
}
