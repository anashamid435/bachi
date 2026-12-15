'use client';

import { useSyncExternalStore } from 'react';

const subscribe = () => () => undefined;

/**
 * False while the server renders and during hydration, true afterwards.
 * Use it for anything the server cannot know (theme, random picks), so the
 * first browser render matches the server HTML.
 */
export const useIsClient = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
