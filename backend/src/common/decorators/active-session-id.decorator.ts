import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/** The request property the access-token guard fills with the session id (Day 3). */
export const REQUEST_SESSION_ID_KEY = 'sessionId';

/**
 * The id of the session the access token belongs to, or `null` when the
 * request carries none: `@ActiveSessionId() sessionId: string | null`.
 */
export const ActiveSessionId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string | null => {
    const request = ctx.switchToHttp().getRequest<Record<string, unknown>>();
    const sessionId = request[REQUEST_SESSION_ID_KEY];
    return typeof sessionId === 'string' ? sessionId : null;
  },
);
