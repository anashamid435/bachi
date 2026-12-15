import type { Metadata } from 'next';
import { FileText, Lock, ShieldCheck } from 'lucide-react';
import { images } from '@/app/_shared/assets/images';
import { ClosingCta } from '@/app/_shared/components/marketing/pageParts/closingCta/closingCta';
import { PageBanner } from '@/app/_shared/components/marketing/pageParts/pageBanner/pageBanner';
import { StatStrip } from '@/app/_shared/components/marketing/pageParts/statStrip/statStrip';
import type { StatStripItem } from '@/app/_shared/components/marketing/pageParts/statStrip/statStrip';
import { BookingDocket } from '@/app/_shared/components/marketing/trustSafety/bookingDocket/bookingDocket';
import { MarketplaceCompare } from '@/app/_shared/components/marketing/trustSafety/marketplaceCompare/marketplaceCompare';

export const metadata: Metadata = {
  title: 'Trust & safety',
  description:
    'How Bachi vets providers, verifies insurance, holds your payment until after the event, and handles it when something goes wrong.',
};

const GUARANTEES: StatStripItem[] = [
  { icon: ShieldCheck, value: 'Every one', label: 'Application reviewed by our team' },
  { icon: FileText, value: 'Verified', label: 'Insurance, where the category needs it' },
  { icon: Lock, value: 'Held', label: 'Your payment, until after the event' },
];

export default function TrustSafetyPage() {
  return (
    <>
      <PageBanner
        eyebrow="Trust & safety"
        title="Booking a Stranger Is a Leap."
        accent="This Is What We Do About It."
        accentOnNewLine
        body="Every provider is reviewed before they appear. Insurance is verified where the category requires it. Your payment is held until after your event."
        image={images.bannerTrustSafety}
      />
      <StatStrip items={GUARANTEES} />
      <MarketplaceCompare />
      <BookingDocket />
      <ClosingCta flush />
    </>
  );
}
