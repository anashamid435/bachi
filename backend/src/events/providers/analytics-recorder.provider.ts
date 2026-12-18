import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AnalyticsEvent } from '../analytics-event.entity';
import type { DomainEventEnvelope } from '../domain-event.envelope';
import { DOMAIN_EVENTS } from '../domain-event.registry';
import { DomainEventDispatcher } from './domain-event.dispatcher';

export const ANALYTICS_RECORDER_HANDLER_ID = 'analytics-recorder';

/** Stores every event marked `analytics: true`, once per event id. */
@Injectable()
export class AnalyticsRecorder implements OnModuleInit {
  constructor(
    private readonly dispatcher: DomainEventDispatcher,
    @InjectRepository(AnalyticsEvent)
    private readonly analyticsEvents: Repository<AnalyticsEvent>,
  ) {}

  onModuleInit(): void {
    this.dispatcher.register('*', ANALYTICS_RECORDER_HANDLER_ID, (event) =>
      this.record(event),
    );
  }

  async record(event: DomainEventEnvelope): Promise<void> {
    if (!DOMAIN_EVENTS[event.name].analytics) return;
    await this.analyticsEvents
      .createQueryBuilder()
      .insert()
      .into(AnalyticsEvent)
      .values({
        eventId: event.id,
        name: event.name,
        version: event.version,
        actorId: event.actorId,
        payload: event.payload,
        occurredAt: new Date(event.occurredAt),
      })
      .orIgnore()
      .execute();
  }
}
