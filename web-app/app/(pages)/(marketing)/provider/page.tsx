import type { Metadata } from 'next';
import { images } from '@/app/_shared/assets/images';
import { PROVIDER_STATS } from '@/app/_shared/components/marketing/becomeProvider/providerContent';
import { ProviderBenefits } from '@/app/_shared/components/marketing/becomeProvider/providerBenefits/providerBenefits';
import { ProviderMarkets } from '@/app/_shared/components/marketing/becomeProvider/providerMarkets/providerMarkets';
import { ProviderSteps } from '@/app/_shared/components/marketing/becomeProvider/providerSteps/providerSteps';
import { PageBanner } from '@/app/_shared/components/marketing/pageParts/pageBanner/pageBanner';
import { StatStrip } from '@/app/_shared/components/marketing/pageParts/statStrip/statStrip';
import { SupportContact } from '@/app/_shared/components/marketing/pageParts/supportContact/supportContact';

export const metadata: Metadata = {
  title: 'Become a provider',
  description:
    'Take bookings on Bachi as a private chef, hibachi chef, DJ, bartender, photographer or member of waitstaff. No listing fee — commission on completed bookings only.',
};

export default function BecomeProviderPage() {
  return (
    <>
      <PageBanner
        image={images.bannerProvider}
        eyebrow="For providers"
        title="Cook, Spin, Pour or Shoot."
        accent="We’ll Handle the Rest."
        accentOnNewLine
        body="Requests arrive with the date, guest count and budget attached — and we hold the payment, so you never chase it."
      />
      <StatStrip items={PROVIDER_STATS} label="What providers get" />
      <ProviderBenefits />
      <ProviderSteps />
      <ProviderMarkets />
      <SupportContact />
    </>
  );
}
