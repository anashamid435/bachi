import type { LucideIcon } from 'lucide-react';
import { Reveal } from '@/app/_shared/components/marketing/pageParts/reveal/reveal';
import styles from './statStrip.module.scss';

export interface StatStripItem {
  icon: LucideIcon;
  /** The gold italic figure, e.g. "24 hours". */
  value: string;
  label: string;
}

interface StatStripProps {
  items: StatStripItem[];
  /** Accessible name for the band. */
  label?: string;
}

/** The band of three guarantees that sits under a page banner. */
export const StatStrip = ({ items, label = 'What we guarantee' }: StatStripProps) => (
  <section className={styles.band} aria-label={label}>
    <span className={styles.ground} aria-hidden="true" />
    <dl className={['container', styles.inner].join(' ')}>
      {items.map(({ icon: Icon, value, label: itemLabel }, index) => (
        <Reveal key={value} delay={index * 90} className={styles.item}>
          <span className={styles.icon} aria-hidden="true">
            <Icon size={20} strokeWidth={1.6} />
          </span>
          <dt className={styles.value}>{value}</dt>
          <dd className={styles.label}>{itemLabel}</dd>
        </Reveal>
      ))}
    </dl>
  </section>
);
