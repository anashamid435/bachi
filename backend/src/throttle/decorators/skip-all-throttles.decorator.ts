import { SetMetadata } from '@nestjs/common';
import { SKIP_ALL_THROTTLES_KEY } from '../throttle.constants';

/**
 * Exempts a route or controller from every throttle tier, per IP and per
 * account. Goes on every webhook controller; signature and Basic-auth checks
 * still apply. (A bare `@SkipThrottle()` skips only the `default` tier.)
 */
export const SkipAllThrottles = () => SetMetadata(SKIP_ALL_THROTTLES_KEY, true);
