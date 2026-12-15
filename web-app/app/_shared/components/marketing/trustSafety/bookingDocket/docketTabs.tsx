'use client';

import type { PointerEvent } from 'react';
import { DOCKET_PROMISES } from '@/app/_shared/components/marketing/trustSafety/bookingDocket/docketData';
import { useRovingTabs } from '@/app/_shared/lib/hooks/useRovingTabs';
import styles from './docketTabs.module.scss';

interface DocketTabsProps {
  selected: number;
  onSelect: (index: number) => void;
  /** Prefix for the tab and detail-panel ids. */
  idBase: string;
}

const CAPTION = 'What we do about it';

/**
 * The six promises as a tablist. Pointing at one (or clicking, or using the
 * arrow keys) selects it; the detail line under the list follows.
 */
export const DocketTabs = ({ selected, onSelect, idBase }: DocketTabsProps) => {
  const { onKeyDown, tabRef } = useRovingTabs(DOCKET_PROMISES.length, selected, onSelect);
  const panelId = `${idBase}-detail`;

  const handlePointerEnter = (index: number) => (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'mouse') onSelect(index);
  };

  return (
    <div>
      <p className={styles.caption}>{CAPTION}</p>
      <div role="tablist" aria-label={CAPTION} className={styles.tabs} onKeyDown={onKeyDown}>
        {DOCKET_PROMISES.map(({ icon: Icon, title }, index) => {
          const isSelected = index === selected;
          return (
            <button
              key={title}
              ref={tabRef(index)}
              type="button"
              role="tab"
              id={`${idBase}-tab-${index}`}
              aria-selected={isSelected}
              aria-controls={panelId}
              tabIndex={isSelected ? 0 : -1}
              className={styles.tab}
              onClick={() => onSelect(index)}
              onPointerEnter={handlePointerEnter(index)}
            >
              <span className={styles.index}>{String(index + 1).padStart(2, '0')}</span>
              <span className={styles.icon} aria-hidden="true">
                <Icon size={20} strokeWidth={1.6} />
              </span>
              <span className={styles.title}>{title}</span>
            </button>
          );
        })}
      </div>
      <p
        id={panelId}
        role="tabpanel"
        aria-labelledby={`${idBase}-tab-${selected}`}
        aria-live="polite"
        className={styles.detail}
      >
        {DOCKET_PROMISES[selected].detail}
      </p>
    </div>
  );
};
