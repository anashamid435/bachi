import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { IDEMPOTENCY_HEADER } from './idempotency.constants';
import { assertIdempotencyKey } from './mutation-idempotency.service';

/**
 * The request's `Idempotency-Key` header, checked: a missing or malformed
 * key is 400 before any work starts. `@IdempotencyKey() key: string`.
 */
export const IdempotencyKey = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const header = ctx.switchToHttp().getRequest<Request>().headers[
      IDEMPOTENCY_HEADER
    ];
    const key = Array.isArray(header) ? header[0] : header;
    assertIdempotencyKey(key);
    return key;
  },
);
