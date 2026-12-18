import { registerAs } from '@nestjs/config';

export interface ThrottleTier {
  name: string;
  limit: number;
  ttlMs: number;
  /** How long a key stays refused once over the limit. */
  blockMs: number;
}

export interface ThrottleConfig {
  /** One switch for every layer. */
  enabled: boolean;
  /** Prefix of every counter key in Redis. */
  keyPrefix: string;
  /** Past this, a counter call gives up and the request is allowed. */
  redisTimeoutMs: number;
  /** Per IP, counted per route, before authentication. */
  ipTiers: ThrottleTier[];
  /** Per account, counted across routes and IPs, after authentication. */
  userTiers: ThrottleTier[];
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

/** On in production, off elsewhere, unless set to exactly `true` or `false`. */
export function throttleEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.THROTTLE_ENABLED === 'true') return true;
  if (env.THROTTLE_ENABLED === 'false') return false;
  return env.NODE_ENV === 'production';
}

export default registerAs('throttle', (): ThrottleConfig => ({
  enabled: throttleEnabled(),
  keyPrefix: process.env.THROTTLE_KEY_PREFIX || 'throttle',
  redisTimeoutMs: 300,
  ipTiers: [
    { name: 'ip-short', limit: 30, ttlMs: 10 * SECOND, blockMs: 10 * SECOND },
    { name: 'default', limit: 300, ttlMs: MINUTE, blockMs: MINUTE },
    { name: 'ip-long', limit: 3000, ttlMs: HOUR, blockMs: HOUR },
  ],
  userTiers: [
    { name: 'user-medium', limit: 300, ttlMs: MINUTE, blockMs: 5 * MINUTE },
    { name: 'user-long', limit: 6000, ttlMs: HOUR, blockMs: 5 * MINUTE },
  ],
}));
