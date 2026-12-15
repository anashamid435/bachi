'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/** Seconds to wait before each retry: 2, 4, 8, 16, then every 30. */
const BACKOFF_SECONDS = [2, 4, 8, 16, 30] as const;

interface BackoffRetryOptions {
  /** Retry only while this is true. */
  active: boolean;
  /** Resolves true once the thing we are waiting for is back. */
  check: () => Promise<boolean>;
  onRecovered: () => void;
}

const waitFor = (attempt: number) =>
  BACKOFF_SECONDS[Math.min(attempt, BACKOFF_SECONDS.length - 1)];

/**
 * Keeps calling `check` with a growing wait between tries while `active`.
 * Exposes a countdown for the screen and `tryNow` for the Try Now button,
 * which checks at once and restarts the waits from the shortest.
 * State only changes inside timer and promise callbacks.
 */
export const useBackoffRetry = ({ active, check, onRecovered }: BackoffRetryOptions) => {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [checking, setChecking] = useState(false);
  const attempt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef({ active, check, onRecovered });
  const countdown = useRef<(left: number) => void>(() => undefined);

  useEffect(() => {
    latest.current = { active, check, onRecovered };
  }, [active, check, onRecovered]);

  const clearTimer = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  const runCheck = useCallback(async () => {
    clearTimer();
    setChecking(true);
    setSecondsLeft(null);
    const ok = await latest.current.check();
    setChecking(false);
    if (!latest.current.active) return;
    if (ok) {
      attempt.current = 0;
      latest.current.onRecovered();
      return;
    }
    const wait = waitFor(attempt.current);
    attempt.current += 1;
    countdown.current(wait);
  }, [clearTimer]);

  // One second of the countdown at a time; at zero, check again.
  useEffect(() => {
    countdown.current = (left: number) => {
      if (!latest.current.active) return;
      setSecondsLeft(left);
      timer.current = setTimeout(() => {
        if (left <= 1) void runCheck();
        else countdown.current(left - 1);
      }, 1000);
    };
  }, [runCheck]);

  // Start the first wait when retrying begins; stop when it ends.
  useEffect(() => {
    if (!active) return;
    attempt.current = 1;
    const start = setTimeout(() => countdown.current(waitFor(0)), 0);
    return () => {
      clearTimeout(start);
      clearTimer();
    };
  }, [active, clearTimer]);

  const tryNow = useCallback(() => {
    attempt.current = 0;
    void runCheck();
  }, [runCheck]);

  return { secondsLeft, checking, tryNow };
};
