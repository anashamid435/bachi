'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';

/**
 * Cookie choice, Day 1 placeholder. It only remembers Accept or Decline in
 * this browser; nothing else loads either way. Day 11 replaces it with the
 * real consent that switches Google Analytics and PostHog on.
 */
export type CookieChoice = 'accepted' | 'declined';

const STORAGE_KEY = 'bachi-cookie-choice';

interface CookieConsentValue {
  choice: CookieChoice | null;
  noticeOpen: boolean;
  choose: (choice: CookieChoice) => void;
  openSettings: () => void;
}

const CookieConsentContext = createContext<CookieConsentValue | null>(null);

// The saved choice lives in localStorage; other tabs report changes through
// the storage event, and this tab through `notify`.
const NOT_READ = 'not-read';
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
};
const readSaved = () => window.localStorage.getItem(STORAGE_KEY);
const readOnServer = () => NOT_READ;

export const CookieConsentProvider = ({ children }: { children: ReactNode }) => {
  const saved = useSyncExternalStore(subscribe, readSaved, readOnServer);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const choice: CookieChoice | null =
    saved === 'accepted' || saved === 'declined' ? saved : null;
  // Ask until a choice is saved; never on the server, which cannot know.
  const noticeOpen = settingsOpen || (saved !== NOT_READ && choice === null);

  const choose = useCallback((next: CookieChoice) => {
    window.localStorage.setItem(STORAGE_KEY, next);
    notify();
    setSettingsOpen(false);
  }, []);

  const openSettings = useCallback(() => setSettingsOpen(true), []);

  const value = useMemo(
    () => ({ choice, noticeOpen, choose, openSettings }),
    [choice, noticeOpen, choose, openSettings],
  );

  return (
    <CookieConsentContext.Provider value={value}>
      {children}
    </CookieConsentContext.Provider>
  );
};

export const useCookieConsent = () => {
  const context = useContext(CookieConsentContext);
  if (!context) {
    throw new Error('useCookieConsent must be used inside CookieConsentProvider');
  }
  return context;
};
