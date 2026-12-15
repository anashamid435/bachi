'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useIsClient } from '@/app/_shared/lib/hooks/useIsClient';

/** Where each guest stands across the scene, as a percentage of its width. */
export const GUEST_POSITIONS = [9, 21, 34, 48, 62, 76, 90] as const;

const STEP = 3; // percent per arrow-key press
const HIT_RANGE = 5; // percent either side of the guest's centre
const HINT_MS = 1600;

export type SpotlightResult = 'idle' | 'miss' | 'found';

const clamp = (value: number) => Math.min(96, Math.max(4, value));

/**
 * The 404 page's little game: move the spotlight along the guests with the
 * pointer or the arrow keys, press Enter or click to check whether it is on
 * the guest wearing the gold party hat.
 */
export const useGuestSpotlight = () => {
  const [x, setX] = useState(50);
  // A fresh party-hat guest each visit, revealed only in the browser so the
  // server HTML and the first browser render agree.
  const [partyGuest] = useState(() => Math.floor(Math.random() * GUEST_POSITIONS.length));
  const target = useIsClient() ? partyGuest : null;
  const [result, setResult] = useState<SpotlightResult>('idle');
  const [hinting, setHinting] = useState(false);
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (hintTimer.current) clearTimeout(hintTimer.current);
    },
    [],
  );

  const moveTo = useCallback((next: number) => {
    setX(clamp(next));
    setResult((current) => (current === 'found' ? current : 'idle'));
  }, []);

  const check = useCallback(() => {
    if (target === null) return;
    const hit = Math.abs(GUEST_POSITIONS[target] - x) <= HIT_RANGE;
    setResult(hit ? 'found' : 'miss');
  }, [target, x]);

  const onPointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const box = event.currentTarget.getBoundingClientRect();
      moveTo(((event.clientX - box.left) / box.width) * 100);
    },
    [moveTo],
  );

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key === 'ArrowLeft') moveTo(x - STEP);
      else if (event.key === 'ArrowRight') moveTo(x + STEP);
      else if (event.key === 'Enter' || event.key === ' ') check();
      else return;
      event.preventDefault();
    },
    [check, moveTo, x],
  );

  const hint = useCallback(() => {
    setHinting(true);
    if (hintTimer.current) clearTimeout(hintTimer.current);
    hintTimer.current = setTimeout(() => setHinting(false), HINT_MS);
  }, []);

  return { x, target, result, hinting, check, onPointerMove, onKeyDown, hint };
};
