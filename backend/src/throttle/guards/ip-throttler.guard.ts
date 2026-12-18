import { ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import throttleConfig from '@/config/throttle.config';
import type { ThrottleConfig } from '@/config/throttle.config';
import { ThrottleStore } from '../providers/throttle.store';
import { TieredThrottlerGuard } from './tiered-throttler.guard';

/**
 * Per-IP tiers on every request, signed in or not: a global guard that runs
 * before authentication, counted per route (`ip-short`, `default`,
 * `ip-long`). The IP is `req.ip`, read through `TRUST_PROXY_HOPS`. A route's
 * `@Throttle({ default: … })` replaces the `default` tier only.
 */
@Injectable()
export class IpThrottlerGuard extends TieredThrottlerGuard {
  constructor(
    @Inject(throttleConfig.KEY) config: ThrottleConfig,
    // Named explicitly: the library guard's own parameter decorator would
    // otherwise ask for its in-memory storage token here.
    @Inject(ThrottleStore) store: ThrottleStore,
    reflector: Reflector,
  ) {
    super(config.ipTiers, config, store, reflector);
  }

  protected generateKey(
    context: ExecutionContext,
    tracker: string,
    tierName: string,
  ): string {
    const route = `${context.getClass().name}.${context.getHandler().name}`;
    return `${this.throttle.keyPrefix}:ip:${tierName}:${route}:${tracker}`;
  }
}
