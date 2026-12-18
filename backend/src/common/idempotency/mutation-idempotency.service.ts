import { createHash } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import {
  IDEMPOTENCY_KEY_INVALID_MESSAGE,
  IDEMPOTENCY_KEY_PATTERN,
  IDEMPOTENCY_KEY_REUSED_MESSAGE,
} from './idempotency.constants';
import { MutationKey, MutationResult } from './mutation-key.entity';

/** Refuses a missing or malformed key with 400. */
export function assertIdempotencyKey(key: unknown): asserts key is string {
  if (typeof key !== 'string' || !IDEMPOTENCY_KEY_PATTERN.test(key)) {
    throw new BadRequestException({
      message: IDEMPOTENCY_KEY_INVALID_MESSAGE,
      code: 'idempotency_key_invalid',
    });
  }
}

/**
 * Makes a write safe to retry. Inside the caller's transaction it takes an
 * advisory lock on (actor, operation, key), so two copies of one request
 * queue up instead of both writing. A retry with the same body gets the
 * first answer; the same key with a different body is 409.
 */
@Injectable()
export class MutationIdempotencyService {
  async execute<T>(
    manager: EntityManager,
    actorId: string,
    operation: string,
    key: string,
    payload: unknown,
    work: (manager: EntityManager) => Promise<T>,
  ): Promise<T> {
    assertIdempotencyKey(key);
    if (!manager.queryRunner?.isTransactionActive) {
      throw new Error('MutationIdempotencyService.execute needs a transaction');
    }

    const payloadHash = hashPayload(payload);
    await manager.query(
      'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
      [`mutation:${actorId}:${operation}:${key}`],
    );

    const existing = await manager.findOne(MutationKey, {
      where: { actorId, operation, key },
    });
    if (existing) {
      if (existing.payloadHash !== payloadHash) {
        throw new ConflictException({
          message: IDEMPOTENCY_KEY_REUSED_MESSAGE,
          code: 'idempotency_key_reused',
        });
      }
      return existing.result as T;
    }

    const result = await work(manager);
    await manager.insert(MutationKey, {
      actorId,
      operation,
      key,
      payloadHash,
      result: toJson(result) as MutationResult,
    });
    return result;
  }
}

/** SHA-256 of the payload as JSON with object keys sorted at every level. */
export function hashPayload(payload: unknown): string {
  return createHash('sha256').update(stableJson(payload)).digest('hex');
}

function stableJson(value: unknown): string {
  return JSON.stringify(sortKeys(toJson(value)));
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((k) => [k, sortKeys((value as Record<string, unknown>)[k])]),
    );
  }
  return value;
}

/** What the value looks like once sent as JSON (dates become strings). */
function toJson(value: unknown): unknown {
  return value === undefined ? null : JSON.parse(JSON.stringify(value));
}
