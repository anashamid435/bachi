'use client';

import { createElement, useEffect, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import styles from './reveal.module.scss';

type RevealTag = 'div' | 'li' | 'section' | 'span' | 'p';

interface RevealProps {
  children: ReactNode;
  /** rise: fade up · fade: fade only · scale: grow in · clip: rise out of a mask (headlines). */
  variant?: 'rise' | 'fade' | 'scale' | 'clip';
  /** Stagger, in milliseconds. */
  delay?: number;
  as?: RevealTag;
  className?: string;
  style?: CSSProperties;
}

/**
 * Plays a one-time entrance when the element scrolls into view. Once shown it
 * carries `data-shown`, so a parent stylesheet can start its own animations
 * from the same moment. Reduced motion shows everything at rest.
 */
export const Reveal = ({
  children,
  variant = 'rise',
  delay = 0,
  as = 'div',
  className,
  style,
}: RevealProps) => {
  // A callback ref kept in state, so the observer attaches once the node exists.
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!node || shown) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          observer.disconnect();
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [node, shown]);

  return createElement(
    as,
    {
      ref: setNode,
      className: [styles.reveal, styles[variant], className].filter(Boolean).join(' '),
      'data-shown': shown ? '' : undefined,
      style: delay ? { ...style, transitionDelay: `${delay}ms` } : style,
    },
    variant === 'clip' ? <span className={styles.masked}>{children}</span> : children,
  );
};
