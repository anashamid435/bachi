import type { ReactNode } from 'react';
import { Eyebrow } from '@/app/_shared/components/marketing/eyebrow/eyebrow';
import styles from './errorStage.module.scss';

interface ErrorStageProps {
  eyebrow: string;
  title: ReactNode;
  body: ReactNode;
  actions?: ReactNode;
  /** The illustration panel on the right. */
  art?: ReactNode;
  /** Use 'h2' when the stage sits inside a page that already has an h1. */
  titleAs?: 'h1' | 'h2';
  className?: string;
}

/**
 * Full-height error layout: copy and actions on the left, art on the right.
 * Always dark, in both themes, as on the live site.
 */
export const ErrorStage = ({
  eyebrow,
  title,
  body,
  actions,
  art,
  titleAs: Title = 'h1',
  className,
}: ErrorStageProps) => (
  <div className={['dark', styles.stage, className].filter(Boolean).join(' ')}>
    <div className={`container ${styles.inner}`}>
      <div className={styles.copy}>
        <Eyebrow tone="gold">{eyebrow}</Eyebrow>
        <Title className={styles.title}>{title}</Title>
        <div className={styles.body}>{body}</div>
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
      {art && <div className={styles.art}>{art}</div>}
    </div>
  </div>
);
