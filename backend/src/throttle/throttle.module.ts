import { Global, Module } from '@nestjs/common';
import { IpThrottlerGuard } from './guards/ip-throttler.guard';
import { UserThrottlerGuard } from './guards/user-throttler.guard';
import { ThrottleStore } from './providers/throttle.store';

/**
 * Request throttling. The two guards are global (`APP_GUARD` in
 * `app.module.ts`), around authentication: per IP before, per account after.
 */
@Global()
@Module({
  providers: [ThrottleStore, IpThrottlerGuard, UserThrottlerGuard],
  exports: [ThrottleStore, IpThrottlerGuard, UserThrottlerGuard],
})
export class ThrottleModule {}
