import { Sparkle } from 'lucide-react';
import type { ReactNode } from 'react';
import styles from './eyebrow.module.scss';

interface EyebrowProps {
  children: ReactNode;
  /** The small gold sparkle before the label. */
  withSparkle?: boolean;
  tone?: 'muted' | 'gold';
  className?: string;
}

/** The small uppercase label that sits above every section title. */
export const Eyebrow = ({
  children,
  withSparkle = true,
  tone = 'muted',
  className,
}: EyebrowProps) => (
  <p
    className={[styles.eyebrow, styles[`eyebrow--${tone}`], className]
      .filter(Boolean)
      .join(' ')}
  >
    {withSparkle && (
      <Sparkle className={styles.sparkle} size={11} strokeWidth={2} aria-hidden="true" />
    )}
    <span>{children}</span>
  </p>
);
