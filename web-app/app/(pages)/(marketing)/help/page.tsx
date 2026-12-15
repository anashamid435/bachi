import type { Metadata } from 'next';
import { images } from '@/app/_shared/assets/images';
import { HELP_FAQ_COUNT } from '@/app/_shared/components/marketing/help/helpFaqs';
import { HelpQuestions } from '@/app/_shared/components/marketing/help/helpQuestions/helpQuestions';
import { PageBanner } from '@/app/_shared/components/marketing/pageParts/pageBanner/pageBanner';
import { SupportContact } from '@/app/_shared/components/marketing/pageParts/supportContact/supportContact';
import { CtaLink } from '@/app/_shared/components/ui/ctaLink/ctaLink';
import { ROUTES } from '@/app/_shared/lib/config/routes';

export const metadata: Metadata = {
  title: 'Help centre',
  description:
    'Answers for customers and providers — booking, payments, cancellations, vetting, and how to reach the Bachi team.',
};

export default function HelpPage() {
  return (
    <>
      <PageBanner
        image={images.bannerHelp}
        eyebrow="Support"
        title="Answers, and"
        accent="a Person When You Need One."
        body={`Everything customers and providers ask, in one place — ${HELP_FAQ_COUNT} answers across booking, payments, trust, the services themselves, and taking bookings as a provider.`}
      >
        <CtaLink href={ROUTES.howItWorks} size="lg">
          How Booking Works
        </CtaLink>
        <CtaLink href={ROUTES.trustSafety} variant="outline" size="lg">
          Trust & Safety
        </CtaLink>
      </PageBanner>
      <HelpQuestions />
      <SupportContact />
    </>
  );
}
