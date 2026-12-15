import type { ReactNode } from 'react';
import { Eyebrow } from '@/app/_shared/components/marketing/eyebrow/eyebrow';
import styles from './sectionHeading.module.scss';

interface SectionHeadingProps {
  eyebrow?: string;
  /** The title. Use <br /> where the live site breaks the line. */
  title: ReactNode;
  lede?: ReactNode;
  align?: 'start' | 'center';
  /** A link or button shown at the end of the row (start-aligned only). */
  action?: ReactNode;
  as?: 'h1' | 'h2';
  id?: string;
  className?: string;
}

/** Eyebrow, title, short lede and an optional action: the top of each section. */
export const SectionHeading = ({
  eyebrow,
  title,
  lede,
  align = 'start',
  action,
  as: Tag = 'h2',
  id,
  className,
}: SectionHeadingProps) => (
  <div
    className={[styles.heading, styles[`heading--${align}`], className]
      .filter(Boolean)
      .join(' ')}
  >
    <div className={styles.copy}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <Tag id={id} className={styles.title}>
        {title}
      </Tag>
      {lede && <p className={styles.lede}>{lede}</p>}
    </div>
    {action && align === 'start' && <div className={styles.action}>{action}</div>}
  </div>
);
