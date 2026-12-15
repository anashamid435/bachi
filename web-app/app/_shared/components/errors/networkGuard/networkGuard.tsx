'use client';

import { OfflineDialog } from '@/app/_shared/components/errors/offlineDialog/offlineDialog';
import { OutageScreen } from '@/app/_shared/components/errors/outageScreen/outageScreen';
import { useNetworkGuard } from '@/app/_shared/lib/hooks/useNetworkGuard';

/**
 * Watches the connection and the API for the whole site.
 * No connection → offline dialog (retries, Try Now, then "You're back").
 * Online but the API is down → the outage screen, never a blank page.
 */
export const NetworkGuard = () => {
  const { state, offlineRetry, outageRetry } = useNetworkGuard();

  if (state === 'offline' || state === 'back') {
    return (
      <OfflineDialog
        mode={state}
        secondsLeft={offlineRetry.secondsLeft}
        checking={offlineRetry.checking}
        onTryNow={offlineRetry.tryNow}
      />
    );
  }

  if (state === 'apiDown') {
    return (
      <OutageScreen
        secondsLeft={outageRetry.secondsLeft}
        checking={outageRetry.checking}
        onTryNow={outageRetry.tryNow}
      />
    );
  }

  return null;
};
