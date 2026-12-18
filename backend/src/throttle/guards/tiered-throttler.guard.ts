import { ExecutionContext, HttpException, HttpStatus } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { ThrottlerLimitDetail } from '@nestjs/throttler/dist/throttler.guard.interface';
import type { ThrottleConfig, ThrottleTier } from '@/config/throttle.config';
import { ThrottleStore } from '../providers/throttle.store';
import {
  SKIP_ALL_THROTTLES_KEY,
  TOO_MANY_REQUESTS_MESSAGE,
} from '../throttle.constants';

/**
 * The library guard with our tiers, our Redis store, the on/off switch,
 * `@SkipAllThrottles()` and our 429: `{ statusCode, message,
 * retryAfterSeconds }` with a `Retry-After` header.
 */
export abstract class TieredThrottlerGuard extends ThrottlerGuard {
  protected constructor(
    tiers: ThrottleTier[],
    protected readonly throttle: ThrottleConfig,
    store: ThrottleStore,
    reflector: Reflector,
  ) {
    super(
      {
        throttlers: tiers.map((tier) => ({
          name: tier.name,
          limit: tier.limit,
          ttl: tier.ttlMs,
          blockDuration: tier.blockMs,
        })),
      },
      store,
      reflector,
    );
  }

  protected shouldSkip(context: ExecutionContext): Promise<boolean> {
    return Promise.resolve(this.skipsEveryTier(context));
  }

  /** Throttling is off, the request is not HTTP, or the route has `@SkipAllThrottles()`. */
  protected skipsEveryTier(context: ExecutionContext): boolean {
    if (!this.throttle.enabled || context.getType() !== 'http') return true;
    const skipAll = this.reflector.getAllAndOverride<boolean>(
      SKIP_ALL_THROTTLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    return skipAll === true;
  }

  protected throwThrottlingException(
    context: ExecutionContext,
    detail: ThrottlerLimitDetail,
  ): Promise<void> {
    const retryAfterSeconds = Math.max(1, detail.timeToBlockExpire);
    const { res } = this.getRequestResponse(context);
    this.setResponseHeader(res, 'Retry-After', retryAfterSeconds);
    throw new HttpException(
      {
        statusCode: HttpStatus.TOO_MANY_REQUESTS,
        message: TOO_MANY_REQUESTS_MESSAGE,
        error: 'Too Many Requests',
        retryAfterSeconds,
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
