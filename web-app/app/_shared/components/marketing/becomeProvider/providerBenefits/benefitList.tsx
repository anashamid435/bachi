'use client';

import { useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { ChevronDown } from 'lucide-react';
import { PROVIDER_BENEFITS } from '@/app/_shared/components/marketing/becomeProvider/providerContent';
import styles from './benefitList.module.scss';

const NAV_KEYS = ['ArrowDown', 'ArrowUp', 'Home', 'End'];

/**
 * Numbered benefit rows. One is open at a time (the first, to begin with),
 * and the open one can be closed. Arrow keys, Home and End move between rows.
 * Reads its rows itself: the lucide icons cannot cross from a server component.
 */
export const BenefitList = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const toggle = (index: number) => {
    setOpenIndex((current) => (current === index ? null : index));
  };

  const moveFocus = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!NAV_KEYS.includes(event.key)) return;
    event.preventDefault();
    const last = PROVIDER_BENEFITS.length - 1;
    const next = {
      ArrowDown: index === last ? 0 : index + 1,
      ArrowUp: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next !== undefined) buttons.current[next]?.focus();
  };

  return (
    <ul className={styles.rows}>
      {PROVIDER_BENEFITS.map(({ icon: Icon, title, body }, index) => {
        const open = openIndex === index;
        const headerId = `benefit-header-${index}`;
        const panelId = `benefit-panel-${index}`;

        return (
          <li
            key={title}
            className={[styles.row, open ? styles.rowOpen : ''].filter(Boolean).join(' ')}
          >
            <h3 className={styles.rowHeading}>
              <button
                ref={(node) => {
                  buttons.current[index] = node;
                }}
                type="button"
                id={headerId}
                aria-expanded={open}
                aria-controls={panelId}
                className={styles.rowButton}
                onClick={() => toggle(index)}
                onKeyDown={(event) => moveFocus(event, index)}
              >
                <span className={styles.ordinal}>{String(index + 1).padStart(2, '0')}</span>
                <span className={styles.rowTitle}>
                  <Icon className={styles.rowIcon} size={20} strokeWidth={1.5} aria-hidden="true" />
                  {title}
                </span>
                <ChevronDown
                  className={styles.chevron}
                  size={20}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={headerId}
              className={styles.panel}
              inert={!open}
            >
              <div className={styles.panelInner}>
                <p className={styles.rowBody}>{body}</p>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
};
