import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { runsJobs } from '@/config/queue.config';
import { AnalyticsEvent } from './analytics-event.entity';
import { AnalyticsRecorder } from './providers/analytics-recorder.provider';
import { DomainEventDispatcher } from './providers/domain-event.dispatcher';
import { DomainEventsProcessor } from './providers/domain-events.processor';
import { DomainEventsService } from './providers/domain-events.service';
import { IdempotencyService } from './providers/idempotency.service';

/** The shared event contract: publish, handle, record analytics. */
@Global()
@Module({
  imports: [TypeOrmModule.forFeature([AnalyticsEvent])],
  providers: [
    IdempotencyService,
    DomainEventDispatcher,
    DomainEventsService,
    AnalyticsRecorder,
    ...(runsJobs() ? [DomainEventsProcessor] : []),
  ],
  exports: [DomainEventsService, DomainEventDispatcher],
})
export class EventsModule {}
