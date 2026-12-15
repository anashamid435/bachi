'use client';

import { useRef } from 'react';
import { ChevronDown } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import styles from './searchField.module.scss';

interface SearchFieldProps {
  icon: LucideIcon;
  label: string;
  /** Small note beside the label, e.g. "optional". */
  hint?: string;
  /** Nothing chosen yet: the value shows in the muted placeholder colour. */
  empty: boolean;
  /** The control itself. It carries its own accessible label. */
  children: ReactNode;
}

/**
 * One cell of the hero search: a gold label rail and the control beside it,
 * or above it when the cell is narrow.
 */
export const SearchField = ({ icon: Icon, label, hint, empty, children }: SearchFieldProps) => {
  const controlRef = useRef<HTMLDivElement>(null);

  // The rail is a bigger target for the control beside it.
  const openControl = () => {
    const control = controlRef.current?.querySelector<HTMLElement>('input, button');
    control?.focus();
    control?.click();
  };

  return (
    <div className={styles.field}>
      <div className={[styles.box, empty ? styles.empty : ''].filter(Boolean).join(' ')}>
        <span className={styles.rail} aria-hidden="true" onClick={openControl}>
          <Icon className={styles.icon} size={20} strokeWidth={1.5} />
          <span className={styles.label}>
            {label}
            {hint && <span className={styles.hint}>{hint}</span>}
          </span>
        </span>
        <div ref={controlRef} className={styles.control}>
          {children}
        </div>
        <ChevronDown className={styles.chevron} size={20} strokeWidth={1.75} aria-hidden="true" />
      </div>
    </div>
  );
};
