export class TimeoutError extends Error {
  constructor(label: string, ms: number) {
    super(`${label} took longer than ${ms} ms`);
    this.name = 'TimeoutError';
  }
}

/**
 * The promise's result, or a `TimeoutError` after `ms`. The work is not
 * cancelled; a late failure of it is swallowed rather than left unhandled.
 */
export function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  label = 'The operation',
): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new TimeoutError(label, ms)), ms);
  });
  promise.catch(() => undefined);
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
