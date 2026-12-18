import type { JobsOptions } from 'bullmq';

/** Retry convention for event jobs: 5 tries, 2 s then doubling; failed jobs kept. */
export const EVENT_JOB_OPTIONS: JobsOptions = {
  attempts: 5,
  backoff: { type: 'exponential', delay: 2000 },
  removeOnComplete: { age: 24 * 60 * 60, count: 5000 },
  removeOnFail: false,
};

/** Past this, publishing gives up on the queue and handles the event in-process. */
export const QUEUE_ANSWER_TIMEOUT_MS = 2000;

/** How long a finished (event, handler) pair is remembered. */
export const HANDLER_DONE_TTL_SECONDS = 7 * 24 * 60 * 60;

/** A claim left by a crashed delivery frees itself after this. */
export const HANDLER_RUNNING_TTL_MS = 10 * 60 * 1000;

/** Past this, a claim check gives up and the handler runs anyway. */
export const HANDLER_CLAIM_TIMEOUT_MS = 1000;
