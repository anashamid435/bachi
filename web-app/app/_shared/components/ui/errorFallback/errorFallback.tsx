'use client';

import { Flame } from 'lucide-react';
import { ErrorArt } from '@/app/_shared/components/errors/errorArt/errorArt';
import { ErrorStage } from '@/app/_shared/components/errors/errorStage/errorStage';
import { CtaButton, CtaLink } from '@/app/_shared/components/ui/ctaLink/ctaLink';
import { ROUTES } from '@/app/_shared/lib/config/routes';

interface ErrorFallbackProps {
  title?: string;
  message?: string;
  error?: Error;
  onRetry?: () => void;
}

/**
 * The page shown when something breaks while a page renders. Used by
 * app/error.tsx and app/global-error.tsx, and by any section's error.tsx.
 */
export const ErrorFallback = ({
  title = 'This Page Fell Off the Grill',
  message = 'Something failed while loading this page. Try again — it usually works the second time. If it keeps happening, head back to your bookings.',
  error,
  onRetry,
}: ErrorFallbackProps) => (
  <ErrorStage
    eyebrow="Something Went Wrong"
    title={title}
    body={
      <>
        <p>{message}</p>
        {process.env.NODE_ENV === 'development' && error?.message && (
          <pre
            style={{
              marginTop: '1rem',
              padding: '0.75rem',
              maxHeight: '10rem',
              overflow: 'auto',
              borderRadius: 'var(--radius-md)',
              background: 'var(--color-bg-sunken)',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.75rem',
              whiteSpace: 'pre-wrap',
            }}
          >
            {error.message}
          </pre>
        )}
      </>
    }
    actions={
      <>
        {onRetry && <CtaButton onClick={onRetry}>Try Again</CtaButton>}
        <CtaLink href={ROUTES.bookings} variant="outline">
          Go to Bookings
        </CtaLink>
      </>
    }
    art={<ErrorArt icon={<Flame size={40} strokeWidth={1.25} />} />}
  />
);
