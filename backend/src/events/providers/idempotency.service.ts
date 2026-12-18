import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type Redis from 'ioredis';
import type { QueueConfig } from '@/config/queue.config';
import { withTimeout } from '@/common/helpers/with-timeout.helper';
import { REDIS_CLIENT } from '@/redis/redis.constants';
import {
  HANDLER_CLAIM_TIMEOUT_MS,
  HANDLER_DONE_TTL_SECONDS,
  HANDLER_RUNNING_TTL_MS,
} from '../events.constants';

/** `run`: this delivery runs the handler. `done`: it already ran. `busy`: another delivery is running it now. */
export type HandlerClaim = 'run' | 'done' | 'busy';

const RUNNING = 'running';
const DONE = 'done';

/**
 * Makes each (event, handler) pair run once across deliveries, with a Redis
 * key per pair: `SET NX` while running, then `done` for 7 days. If Redis does
 * not answer, the handler runs anyway: delivery is at-least-once, so a
 * handler with lasting effects also guards itself in the database.
 */
@Injectable()
export class IdempotencyService {
  private readonly logger = new Logger('EventHandlerClaims');
  private readonly prefix: string;

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    configService: ConfigService,
  ) {
    const queuePrefix =
      configService.get<QueueConfig>('queue')?.prefix ?? 'bull';
    this.prefix = `${queuePrefix}:event-handled`;
  }

  async claim(eventId: string, handlerId: string): Promise<HandlerClaim> {
    const key = this.keyOf(eventId, handlerId);
    try {
      const set = await withTimeout(
        this.redis.set(key, RUNNING, 'PX', HANDLER_RUNNING_TTL_MS, 'NX'),
        HANDLER_CLAIM_TIMEOUT_MS,
        'Claiming an event handler',
      );
      if (set === 'OK') return 'run';
      const state = await withTimeout(
        this.redis.get(key),
        HANDLER_CLAIM_TIMEOUT_MS,
        'Reading an event handler claim',
      );
      if (state === DONE) return 'done';
      return state === null ? 'run' : 'busy';
    } catch (error) {
      this.logger.warn(
        `${key}: ${messageOf(error)}; running the handler anyway`,
      );
      return 'run';
    }
  }

  async markDone(eventId: string, handlerId: string): Promise<void> {
    await this.quietly(
      this.redis.set(
        this.keyOf(eventId, handlerId),
        DONE,
        'EX',
        HANDLER_DONE_TTL_SECONDS,
      ),
    );
  }

  async release(eventId: string, handlerId: string): Promise<void> {
    await this.quietly(this.redis.del(this.keyOf(eventId, handlerId)));
  }

  private async quietly(command: Promise<unknown>): Promise<void> {
    try {
      await withTimeout(
        command,
        HANDLER_CLAIM_TIMEOUT_MS,
        'Updating an event handler claim',
      );
    } catch (error) {
      this.logger.warn(messageOf(error));
    }
  }

  private keyOf(eventId: string, handlerId: string): string {
    return `${this.prefix}:${eventId}:${handlerId}`;
  }
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
