import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ThrottlerStorage } from '@nestjs/throttler';
import type { ThrottlerStorageRecord } from '@nestjs/throttler/dist/throttler-storage-record.interface';
import type Redis from 'ioredis';
import throttleConfig from '@/config/throttle.config';
import type { ThrottleConfig } from '@/config/throttle.config';
import { withTimeout } from '@/common/helpers/with-timeout.helper';
import { REDIS_CLIENT } from '@/redis/redis.constants';

/**
 * One hit, atomically. A key that is blocked is refused without counting.
 * Otherwise the hit is counted in a fixed window; going over the limit
 * blocks the key for the block duration and starts the count again after.
 * Returns { hits, ms left in window or block, blocked 0|1, ms left in block }.
 */
const HIT_SCRIPT = `
local hitsKey, blockKey = KEYS[1], KEYS[2]
local ttlMs, limit, blockMs = tonumber(ARGV[1]), tonumber(ARGV[2]), tonumber(ARGV[3])
local blockLeft = redis.call('PTTL', blockKey)
if blockLeft > 0 then
  return { limit + 1, blockLeft, 1, blockLeft }
end
local hits = redis.call('INCR', hitsKey)
local ttlLeft = redis.call('PTTL', hitsKey)
if ttlLeft < 0 then
  redis.call('PEXPIRE', hitsKey, ttlMs)
  ttlLeft = ttlMs
end
if hits > limit then
  if blockMs > 0 then
    redis.call('SET', blockKey, '1', 'PX', blockMs)
    redis.call('DEL', hitsKey)
    return { hits, blockMs, 1, blockMs }
  end
  return { hits, ttlLeft, 1, ttlLeft }
end
return { hits, ttlLeft, 0, 0 }
`;

type RedisWithThrottle = Redis & {
  throttleHit(
    hitsKey: string,
    blockKey: string,
    ttlMs: number,
    limit: number,
    blockMs: number,
  ): Promise<number[]>;
};

const ALLOWED: ThrottlerStorageRecord = {
  totalHits: 0,
  timeToExpire: 0,
  isBlocked: false,
  timeToBlockExpire: 0,
};

/** How often a fail-open is logged while Redis stays unreachable. */
const FAIL_OPEN_LOG_EVERY_MS = 60_000;

/**
 * After a failure, Redis is not asked again for this long: during an outage
 * requests pass at once instead of each tier waiting 300 ms.
 */
const PAUSE_AFTER_FAILURE_MS = 5_000;

/**
 * Throttle counters in Redis, shared by every instance and kept across
 * restarts. Fails open: if Redis does not answer within 300 ms the request
 * is allowed and the failure logged (at most once a minute); counting then
 * pauses for 5 seconds before Redis is tried again.
 */
@Injectable()
export class ThrottleStore implements ThrottlerStorage {
  private readonly logger = new Logger('Throttle');
  private readonly redis: RedisWithThrottle;
  private lastFailOpenLog = 0;
  private pausedUntil = 0;

  constructor(
    @Inject(REDIS_CLIENT) redis: Redis,
    @Inject(throttleConfig.KEY) private readonly config: ThrottleConfig,
  ) {
    redis.defineCommand('throttleHit', { numberOfKeys: 2, lua: HIT_SCRIPT });
    this.redis = redis as RedisWithThrottle;
  }

  async increment(
    key: string,
    ttl: number,
    limit: number,
    blockDuration: number,
  ): Promise<ThrottlerStorageRecord> {
    if (Date.now() < this.pausedUntil) return ALLOWED;
    try {
      const reply = await withTimeout(
        this.redis.throttleHit(
          key,
          `${key}:blocked`,
          ttl,
          limit,
          blockDuration,
        ),
        this.config.redisTimeoutMs,
        'The throttle counter',
      );
      const [totalHits, msLeft, blocked, blockMsLeft] = reply.map(Number);
      return {
        totalHits,
        timeToExpire: Math.ceil(msLeft / 1000),
        isBlocked: blocked === 1,
        timeToBlockExpire: blocked === 1 ? Math.ceil(blockMsLeft / 1000) : 0,
      };
    } catch (error) {
      this.pausedUntil = Date.now() + PAUSE_AFTER_FAILURE_MS;
      this.logFailOpen(error);
      return ALLOWED;
    }
  }

  private logFailOpen(error: unknown): void {
    const now = Date.now();
    if (now - this.lastFailOpenLog < FAIL_OPEN_LOG_EVERY_MS) return;
    this.lastFailOpenLog = now;
    this.logger.warn(
      `Throttling skipped, requests allowed: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }
}
