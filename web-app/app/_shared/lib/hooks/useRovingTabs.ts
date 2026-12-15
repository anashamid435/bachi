import { useRef } from 'react';
import type { KeyboardEvent } from 'react';

const STEP: Record<string, number> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

/**
 * Arrow-key, Home and End handling for a tablist with a roving tabindex.
 * Moves the selection from the selected tab and puts focus on the new one.
 */
export const useRovingTabs = (
  count: number,
  selected: number,
  onSelect: (index: number) => void,
) => {
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    let next: number;
    if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = count - 1;
    else if (event.key in STEP) next = (selected + STEP[event.key] + count) % count;
    else return;

    event.preventDefault();
    onSelect(next);
    tabs.current[next]?.focus();
  };

  const tabRef = (index: number) => (node: HTMLButtonElement | null) => {
    tabs.current[index] = node;
  };

  return { onKeyDown, tabRef };
};
