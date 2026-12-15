'use client';

import { useEffect } from 'react';
import { fontVariables } from '@/app/_shared/assets/fonts';
import { ErrorFallback } from '@/app/_shared/components/ui/errorFallback/errorFallback';
import './globals.css';

/**
 * Replaces the root layout when the layout itself fails, so it brings its own
 * <html>, fonts and the default dark theme.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Global application error:', error);
  }, [error]);

  return (
    <html lang="en" className={`${fontVariables} dark`}>
      <body className="antialiased min-h-screen">
        <ErrorFallback error={error} onRetry={reset} />
      </body>
    </html>
  );
}
