import { Logger } from '@nestjs/common';

export interface ForEachDueOptions<T> {
  /** Names the sweep in the log. */
  label: string;
  /** The next due rows after `cursor` (`null` first), ordered by that cursor. */
  fetchBatch: (cursor: string | null, limit: number) => Promise<T[]>;
  /** The row's cursor value, usually its id. */
  cursorOf: (row: T) => string;
  /** Handles one row; a failure is logged and the sweep moves on. */
  handle: (row: T) => Promise<void>;
  batchSize?: number;
  logger?: Logger;
}

export interface ForEachDueResult {
  processed: number;
  failed: number;
}

/**
 * Runs a sweep over due rows in batches. Hourly sweeps use it to catch
 * whatever a timer missed. One row's failure never stops the rest; it stays
 * due and the next sweep tries it again. The cursor moves forward, so a
 * failing row is not retried within the same run.
 */
export async function forEachDue<T>(
  options: ForEachDueOptions<T>,
): Promise<ForEachDueResult> {
  const logger = options.logger ?? new Logger('Sweep');
  const batchSize = options.batchSize ?? 100;
  const result: ForEachDueResult = { processed: 0, failed: 0 };
  let cursor: string | null = null;

  for (;;) {
    const batch = await options.fetchBatch(cursor, batchSize);
    for (const row of batch) {
      try {
        await options.handle(row);
        result.processed += 1;
      } catch (error) {
        result.failed += 1;
        logger.error(
          `${options.label}: ${options.cursorOf(row)} failed`,
          error instanceof Error ? error.stack : String(error),
        );
      }
    }
    if (batch.length < batchSize) break;
    cursor = options.cursorOf(batch[batch.length - 1]);
  }

  if (result.processed || result.failed) {
    logger.log(
      `${options.label}: ${result.processed} done, ${result.failed} failed`,
    );
  }
  return result;
}
