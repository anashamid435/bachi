/** Request header every booking, money, quote, package and form write takes. */
export const IDEMPOTENCY_HEADER = 'idempotency-key';

/** 1–100 letters, digits, dashes or underscores. */
export const IDEMPOTENCY_KEY_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;

export const IDEMPOTENCY_KEY_INVALID_MESSAGE =
  'Send an Idempotency-Key header of 1 to 100 letters, digits, dashes or underscores.';

export const IDEMPOTENCY_KEY_REUSED_MESSAGE =
  'This Idempotency-Key was already used for a different request. Send a new key for a new action.';
