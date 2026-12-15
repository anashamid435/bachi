'use client';

import { useRovingTabs } from '@/app/_shared/lib/hooks/useRovingTabs';
import { COMPARE_VIEWS } from '@/app/_shared/components/marketing/trustSafety/marketplaceCompare/compareData';
import type { CompareView } from '@/app/_shared/components/marketing/trustSafety/marketplaceCompare/compareData';
import styles from './marketplaceCompare.module.scss';

interface CompareSwitchProps {
  view: CompareView;
  onChange: (view: CompareView) => void;
  /** Prefix for the tab ids; the rows panel is `${idBase}-rows`. */
  idBase: string;
}

/** The two-way pill switch: "On a directory" / "On Bachi". */
export const CompareSwitch = ({ view, onChange, idBase }: CompareSwitchProps) => {
  const selected = COMPARE_VIEWS.findIndex((option) => option.id === view);
  const { onKeyDown, tabRef } = useRovingTabs(COMPARE_VIEWS.length, selected, (index) =>
    onChange(COMPARE_VIEWS[index].id),
  );

  return (
    <div
      role="tablist"
      aria-label="Compare a directory with Bachi"
      className={styles.switch}
      data-view={view}
      onKeyDown={onKeyDown}
    >
      <span className={styles.thumb} aria-hidden="true" />
      {COMPARE_VIEWS.map((option, index) => {
        const isSelected = option.id === view;
        return (
          <button
            key={option.id}
            ref={tabRef(index)}
            type="button"
            role="tab"
            id={`${idBase}-tab-${option.id}`}
            aria-selected={isSelected}
            aria-controls={`${idBase}-rows`}
            tabIndex={isSelected ? 0 : -1}
            className={styles.option}
            onClick={() => onChange(option.id)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
};
