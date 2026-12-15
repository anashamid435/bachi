'use client';

import { RefreshCw } from 'lucide-react';
import { ErrorArt } from '@/app/_shared/components/errors/errorArt/errorArt';
import { ErrorStage } from '@/app/_shared/components/errors/errorStage/errorStage';
import { CtaButton } from '@/app/_shared/components/ui/ctaLink/ctaLink';
import styles from './outageScreen.module.scss';

interface OutageScreenProps {
  secondsLeft: number | null;
  checking: boolean;
  onTryNow: () => void;
}

/**
 * Shown over the whole site while the device is online but the Bachi API is
 * not answering, so a visitor never lands on a blank or half-broken page.
 */
export const OutageScreen = ({ secondsLeft, checking, onTryNow }: OutageScreenProps) => (
  <div className={styles.overlay} role="alert" aria-live="assertive">
    <ErrorStage
      eyebrow="Service Interruption"
      title={
        <>
          We’re Resetting
          <br />
          the Room
        </>
      }
      body={
        <>
          <p>
            Bachi isn’t answering right now, so pages can’t load. Nothing is
            wrong on your side. We’ll keep trying and bring the page back the
            moment we’re up.
          </p>
          <p className={styles.status} aria-live="polite">
            {checking || secondsLeft === null
              ? 'Checking now…'
              : `Trying again in ${secondsLeft}s`}
          </p>
        </>
      }
      actions={
        <CtaButton onClick={onTryNow} disabled={checking} size="lg">
          {checking ? 'Trying Again…' : 'Try Now'}
        </CtaButton>
      }
      art={<ErrorArt icon={<RefreshCw size={40} strokeWidth={1.25} />} spinning />}
    />
  </div>
);
