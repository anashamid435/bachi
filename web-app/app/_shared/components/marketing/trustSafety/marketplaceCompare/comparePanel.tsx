'use client';

import { useId, useState } from 'react';
import type { CSSProperties } from 'react';
import { CompareSwitch } from '@/app/_shared/components/marketing/trustSafety/marketplaceCompare/compareSwitch';
import { COMPARE_ROWS } from '@/app/_shared/components/marketing/trustSafety/marketplaceCompare/compareData';
import type { CompareView } from '@/app/_shared/components/marketing/trustSafety/marketplaceCompare/compareData';
import styles from './marketplaceCompare.module.scss';

/** The switch and the five rows it flips between "directory" and "Bachi". */
export const ComparePanel = () => {
  const [view, setView] = useState<CompareView>('bachi');
  const idBase = useId();

  return (
    <div className={styles.panel}>
      <div className={styles.switchRow}>
        <CompareSwitch view={view} onChange={setView} idBase={idBase} />
        <p className={styles.hint}>Same five things, both ways round.</p>
      </div>

      <ol
        id={`${idBase}-rows`}
        role="tabpanel"
        aria-labelledby={`${idBase}-tab-${view}`}
        aria-live="polite"
        className={styles.rows}
        data-view={view}
      >
        {COMPARE_ROWS.map(({ icon: Icon, title, bachi, directory }, index) => (
          <li
            key={title}
            className={styles.row}
            style={{ '--row-index': index } as CSSProperties}
          >
            <span className={styles.rowIndex}>{String(index + 1).padStart(2, '0')}</span>
            <span className={styles.rowIcon} aria-hidden="true">
              <Icon size={20} strokeWidth={1.6} />
            </span>
            <div className={styles.rowText}>
              <h3 className={styles.rowTitle}>{title}</h3>
              <div className={styles.rowLines}>
                <p className={styles.rowLine} data-answer="bachi">
                  {bachi}
                </p>
                <p className={styles.rowLine} data-answer="directory">
                  {directory}
                </p>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
};
