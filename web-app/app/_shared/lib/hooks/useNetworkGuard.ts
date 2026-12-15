'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { API_HEALTH_URL, CONNECTIVITY_PROBE_URL } from '@/app/_shared/lib/config/api';
import { useBackoffRetry } from '@/app/_shared/lib/hooks/useBackoffRetry';

/**
 * ok        everything answers
 * offline   this device has no connection (offline dialog)
 * back      connection just returned ("You're back", closes itself)
 * apiDown   the device is online but the Bachi API is not answering (outage screen)
 */
export type NetworkState = 'ok' | 'offline' | 'back' | 'apiDown';

const API_TIMEOUT_MS = 6000;
const BACK_MESSAGE_MS = 2500;
const RECHECK_ON_FOCUS_AFTER_MS = 30000;

const probe = async (url: string, init?: RequestInit) => {
  try {
    const response = await fetch(url, { cache: 'no-store', ...init });
    return response.ok;
  } catch {
    return false;
  }
};

const isConnected = () =>
  probe(`${CONNECTIVITY_PROBE_URL}?t=${Date.now()}`, { method: 'HEAD' });

const isApiUp = () =>
  probe(API_HEALTH_URL, { signal: AbortSignal.timeout(API_TIMEOUT_MS) });

/** Which state the device and API are in right now. */
const currentState = async (): Promise<NetworkState> => {
  if (!navigator.onLine) return 'offline';
  if (await isApiUp()) return 'ok';
  return (await isConnected()) ? 'apiDown' : 'offline';
};

export const useNetworkGuard = () => {
  const [state, setState] = useState<NetworkState>('ok');
  const lastApiCheck = useRef(0);

  /** Probe in the background and move to whatever state we find. */
  const diagnose = useCallback(() => {
    lastApiCheck.current = Date.now();
    void currentState().then(setState);
  }, []);

  useEffect(() => {
    diagnose();
    const goOffline = () => setState('offline');
    const recheck = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastApiCheck.current > RECHECK_ON_FOCUS_AFTER_MS) {
        diagnose();
      }
    };
    window.addEventListener('offline', goOffline);
    document.addEventListener('visibilitychange', recheck);
    return () => {
      window.removeEventListener('offline', goOffline);
      document.removeEventListener('visibilitychange', recheck);
    };
  }, [diagnose]);

  // Offline: keep checking the connection; say "You're back" when it returns.
  const offlineRetry = useBackoffRetry({
    active: state === 'offline',
    check: isConnected,
    onRecovered: useCallback(() => setState('back'), []),
  });

  // Connection is back: show the message briefly, then check the API again.
  useEffect(() => {
    if (state !== 'back') return;
    const timeout = setTimeout(diagnose, BACK_MESSAGE_MS);
    return () => clearTimeout(timeout);
  }, [state, diagnose]);

  // Try Now straight away when the browser says the connection returned.
  const { tryNow: tryOfflineNow } = offlineRetry;
  useEffect(() => {
    if (state !== 'offline') return;
    window.addEventListener('online', tryOfflineNow);
    return () => window.removeEventListener('online', tryOfflineNow);
  }, [state, tryOfflineNow]);

  // API down: keep checking the API until it answers.
  const outageRetry = useBackoffRetry({
    active: state === 'apiDown',
    check: isApiUp,
    onRecovered: useCallback(() => setState('ok'), []),
  });

  return { state, offlineRetry, outageRetry };
};
