import { ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import throttleConfig from '@/config/throttle.config';
import type { ThrottleConfig } from '@/config/throttle.config';
import { ThrottleStore } from '../providers/throttle.store';
import { TieredThrottlerGuard } from './tiered-throttler.guard';

/**
 * `user:<id>` or `admin:<id>` for a signed-in request, `null` otherwise.
 * Members and admins have separate budgets.
 */
export function accountTrackerOf(req: Record<string, any>): string | null {
  const admin = req.admin as { id?: string | number } | undefined;
  if (admin?.id != null) return `admin:${String(admin.id)}`;
  const user = req.user as
    { id?: string | number; isAdmin?: boolean } | undefined;
  if (user?.id == null) return null;
  return `${user.isAdmin ? 'admin' : 'user'}:${String(user.id)}`;
}

/**
 * Per-account tiers for signed-in requests: a global guard after
 * authentication, counted across routes and IPs (`user-medium`,
 * `user-long`; blocked 5 minutes). Requests with no account pass.
 */
@Injectable()
export class UserThrottlerGuard extends TieredThrottlerGuard {
  constructor(
    @Inject(throttleConfig.KEY) config: ThrottleConfig,
    // Named explicitly: the library guard's own parameter decorator would
    // otherwise ask for its in-memory storage token here.
    @Inject(ThrottleStore) store: ThrottleStore,
    reflector: Reflector,
  ) {
    super(config.userTiers, config, store, reflector);
  }

  protected shouldSkip(context: ExecutionContext): Promise<boolean> {
    const { req } = this.getRequestResponse(context);
    return Promise.resolve(
      this.skipsEveryTier(context) || accountTrackerOf(req) === null,
    );
  }

  protected getTracker(req: Record<string, any>): Promise<string> {
    return Promise.resolve(accountTrackerOf(req) ?? 'anonymous');
  }

  protected generateKey(
    _context: ExecutionContext,
    tracker: string,
    tierName: string,
  ): string {
    return `${this.throttle.keyPrefix}:${tracker}:${tierName}`;
  }
}
