import type { Metadata } from 'next';
import { ErrorStage } from '@/app/_shared/components/errors/errorStage/errorStage';
import { GuestSpotlight } from '@/app/_shared/components/errors/guestSpotlight/guestSpotlight';
import { CtaLink } from '@/app/_shared/components/ui/ctaLink/ctaLink';
import { ROUTES } from '@/app/_shared/lib/config/routes';

export const metadata: Metadata = {
  title: 'Page not found',
};

export default function NotFound() {
  return (
    <ErrorStage
      eyebrow="Error 404"
      title={
        <>
          This Page Isn’t
          <br />
          on the Guest List
        </>
      }
      body={
        <p>
          The link may be out of date, or the address has a typo. Head home or go
          to your bookings — or find the guest in the gold party hat first.
        </p>
      }
      actions={
        <>
          <CtaLink href={ROUTES.home}>Go Home</CtaLink>
          <CtaLink href={ROUTES.bookings} variant="outline">
            Go to Bookings
          </CtaLink>
        </>
      }
      art={<GuestSpotlight />}
    />
  );
}
