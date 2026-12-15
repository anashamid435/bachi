import type { ReactNode } from 'react';
import styles from './errorArt.module.scss';

interface ErrorArtProps {
  /** A lucide icon, already sized. */
  icon: ReactNode;
  /** Spin the icon slowly (used while the site is retrying). */
  spinning?: boolean;
}

/** The dark panel with rippling gold rings used beside error copy. */
export const ErrorArt = ({ icon, spinning = false }: ErrorArtProps) => (
  <div className={styles.art} aria-hidden="true">
    <span className={styles.ring} />
    <span className={styles.ring} />
    <span className={[styles.icon, spinning ? styles['icon--spin'] : ''].filter(Boolean).join(' ')}>
      {icon}
    </span>
  </div>
);
