import { registerAs } from '@nestjs/config';

export const APP_ROLES = ['all', 'api', 'worker'] as const;

/**
 * What a process does. `all` (the default, locally and on staging) serves
 * HTTP and runs the jobs; production may split into `api` and `worker`.
 */
export type AppRole = (typeof APP_ROLES)[number];

export interface QueueConfig {
  role: AppRole;
  /** Namespaces every BullMQ key, so two apps can share one Redis. */
  prefix: string;
}

export function appRole(env: NodeJS.ProcessEnv = process.env): AppRole {
  const role = env.APP_ROLE;
  return role === 'api' || role === 'worker' ? role : 'all';
}

/** Whether this process runs queue jobs (every role except `api`). */
export function runsJobs(env: NodeJS.ProcessEnv = process.env): boolean {
  return appRole(env) !== 'api';
}

export default registerAs('queue', (): QueueConfig => ({
  role: appRole(),
  prefix: process.env.QUEUE_PREFIX || 'bull',
}));
