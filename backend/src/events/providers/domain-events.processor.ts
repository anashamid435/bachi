import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job, UnrecoverableError } from 'bullmq';
import { DOMAIN_EVENTS_QUEUE } from '@/queue/queue.constants';
import { parseEnvelope } from '../domain-event.envelope';
import { DomainEventDispatcher } from './domain-event.dispatcher';

/**
 * Runs queued events (registered only where `runsJobs()`). A malformed
 * envelope fails once, without retries; a failed handler retries the job
 * under `EVENT_JOB_OPTIONS`.
 */
@Processor(DOMAIN_EVENTS_QUEUE)
export class DomainEventsProcessor extends WorkerHost {
  constructor(private readonly dispatcher: DomainEventDispatcher) {
    super();
  }

  async process(job: Job): Promise<void> {
    const { envelope, error } = parseEnvelope(job.data);
    if (!envelope) {
      throw new UnrecoverableError(
        `Malformed domain event (job ${job.id}): ${error}`,
      );
    }
    await this.dispatcher.dispatch(envelope);
  }
}
