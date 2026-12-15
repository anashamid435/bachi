'use client';

import type { CSSProperties } from 'react';
import { GuestScene } from '@/app/_shared/components/errors/guestSpotlight/guestScene';
import { GUEST_POSITIONS, useGuestSpotlight } from '@/app/_shared/lib/hooks/useGuestSpotlight';
import styles from './guestSpotlight.module.scss';

const MESSAGES = {
  idle: '',
  miss: 'Not them. Keep looking.',
  found: 'Found them. Enjoy the party.',
} as const;

/** The 404 game: find the guest in the gold party hat with the spotlight. */
export const GuestSpotlight = () => {
  const { x, target, result, hinting, check, onPointerMove, onKeyDown, hint } =
    useGuestSpotlight();

  const stageStyle = {
    '--spot-x': `${x}%`,
    '--hint-x': target === null ? '50%' : `${GUEST_POSITIONS[target]}%`,
  } as CSSProperties;

  return (
    <div className={styles.wrap}>
      <div
        className={[
          styles.stage,
          result === 'found' ? styles['stage--found'] : '',
          hinting ? styles['stage--hint'] : '',
        ]
          .filter(Boolean)
          .join(' ')}
        style={stageStyle}
        tabIndex={0}
        role="group"
        aria-label="Party scene. Move the spotlight with the arrow keys and press Enter to check."
        aria-describedby="spotlight-help"
        onPointerMove={onPointerMove}
        onClick={check}
        onKeyDown={onKeyDown}
      >
        <GuestScene target={target} />
        <span className={styles.dim} aria-hidden="true" />
        <span className={styles.ring} aria-hidden="true" />
        <span className={styles.hintGlow} aria-hidden="true" />
      </div>

      <div className={styles.controls}>
        <button type="button" className={styles.hintButton} onClick={hint}>
          Give Me a Hint
        </button>
        <p className={styles.keys} aria-hidden="true">
          <kbd>←</kbd>
          <kbd>→</kbd> move · <kbd>Enter</kbd> check
        </p>
      </div>

      <p className={styles.result} aria-live="polite">
        {MESSAGES[result]}
      </p>
      <p id="spotlight-help" className={styles.help}>
        Move the spotlight with your pointer or the arrow keys. Click, tap or press
        Enter when it is on the guest in the gold party hat.
      </p>
    </div>
  );
};
