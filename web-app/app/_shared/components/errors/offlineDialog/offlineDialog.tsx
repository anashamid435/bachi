'use client';

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Check, WifiOff } from 'lucide-react';
import { CtaButton } from '@/app/_shared/components/ui/ctaLink/ctaLink';
import styles from './offlineDialog.module.scss';

interface OfflineDialogProps {
  /** 'offline' while there is no connection, 'back' for the short goodbye. */
  mode: 'offline' | 'back';
  secondsLeft: number | null;
  checking: boolean;
  onTryNow: () => void;
}

/** Modal shown while the device has no connection; it closes itself when it returns. */
export const OfflineDialog = ({
  mode,
  secondsLeft,
  checking,
  onTryNow,
}: OfflineDialogProps) => {
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (mode === 'offline') buttonRef.current?.focus();
  }, [mode]);

  const isBack = mode === 'back';

  return createPortal(
    <div className={styles.backdrop}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="offline-title"
        aria-describedby="offline-body"
        className={[styles.dialog, isBack ? styles['dialog--back'] : '']
          .filter(Boolean)
          .join(' ')}
      >
        <span className={styles.badge} aria-hidden="true">
          {isBack ? (
            <Check size={22} strokeWidth={1.75} />
          ) : (
            <WifiOff size={22} strokeWidth={1.5} />
          )}
        </span>

        <p className={styles.eyebrow}>{isBack ? 'Connected' : 'No Internet'}</p>
        <h2 id="offline-title" className={styles.title}>
          {isBack ? 'You’re Back Online' : 'Lost the Signal, Not the Beat'}
        </h2>
        <p id="offline-body" className={styles.body}>
          {isBack
            ? 'Picking up right where you left off.'
            : 'You’re offline, so nothing new can load. We’ll keep checking and close this the moment you’re connected.'}
        </p>

        {!isBack && (
          <div className={styles.footer}>
            <p className={styles.status} aria-live="polite">
              {checking || secondsLeft === null
                ? 'Checking…'
                : `Trying again in ${secondsLeft}s`}
            </p>
            <CtaButton
              ref={buttonRef}
              onClick={onTryNow}
              disabled={checking}
              withArrow={false}
            >
              Try Now
            </CtaButton>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
};
