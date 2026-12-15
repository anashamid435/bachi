import type { Metadata } from 'next';
import { Clock, Lock, ReceiptText } from 'lucide-react';
import { images } from '@/app/_shared/assets/images';
import { PaymentTimeline } from '@/app/_shared/components/marketing/howItWorks/paymentTimeline/paymentTimeline';
import { WhatYouDo } from '@/app/_shared/components/marketing/howItWorks/whatYouDo/whatYouDo';
import { ClosingCta } from '@/app/_shared/components/marketing/pageParts/closingCta/closingCta';
import { PageBanner } from '@/app/_shared/components/marketing/pageParts/pageBanner/pageBanner';
import { StatStrip } from '@/app/_shared/components/marketing/pageParts/statStrip/statStrip';
import type { StatStripItem } from '@/app/_shared/components/marketing/pageParts/statStrip/statStrip';

export const metadata: Metadata = {
  title: 'How it works',
  description:
    'How booking on Bachi works: send a request, the provider answers within 24 hours, and your card is charged only when they accept.',
};

const GUARANTEES: StatStripItem[] = [
  { icon: Clock, value: '24 hours', label: 'Provider response window' },
  { icon: Lock, value: '$0', label: 'Charged until a provider accepts' },
  { icon: ReceiptText, value: '2–3 days', label: 'Provider payout after the event' },
];

export default function HowItWorksPage() {
  return (
    <>
      <PageBanner
        eyebrow="How it works"
        title="Four Steps to a"
        accent="Confirmed Booking"
        body="Compare providers who cover your area, send a request with your card attached, and pay nothing until someone says yes to your date."
        image={images.bannerHowItWorks}
      />
      <StatStrip items={GUARANTEES} />
      <WhatYouDo />
      <PaymentTimeline />
      <ClosingCta />
    </>
  );
}
