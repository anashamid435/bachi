/**
 * Image assets. Files sit beside this index and are imported statically, so
 * `next/image` gets their width, height and blur placeholder for free.
 *
 * Usage: import { images } from '@/app/_shared/assets/images';
 *        <Image src={images.heroPrimary} alt="…" />
 */
import bachiLogo from './brand/bachi-wordmark.svg';
import bannerHelp from './photos/banner-help.jpg';
import bannerHowItWorks from './photos/banner-how-it-works.jpg';
import bannerProvider from './photos/banner-provider.jpg';
import bannerTrustSafety from './photos/banner-trust-safety.jpg';
import categoryChef from './photos/category-chef.jpg';
import categoryDj from './photos/category-dj.jpg';
import closing from './photos/closing.jpg';
import editorialContact from './photos/editorial-contact.jpg';
import editorialProcess from './photos/editorial-process.jpg';
import editorialProvider from './photos/editorial-provider.jpg';
import heroPrimary from './photos/hero-primary.jpg';
import heroSatelliteBooth from './photos/hero-satellite-booth.jpg';
import heroSatellitePour from './photos/hero-satellite-pour.jpg';
import providerCta from './photos/provider-cta.jpg';
import reviewer01 from './photos/reviewer-01.jpg';
import reviewer02 from './photos/reviewer-02.jpg';
import reviewer03 from './photos/reviewer-03.jpg';
import reviewer04 from './photos/reviewer-04.jpg';
import reviewer05 from './photos/reviewer-05.jpg';

export const images = {
  bachiLogo,
  bannerHelp,
  bannerHowItWorks,
  bannerProvider,
  bannerTrustSafety,
  categoryChef,
  categoryDj,
  closing,
  editorialContact,
  editorialProcess,
  editorialProvider,
  heroPrimary,
  heroSatelliteBooth,
  heroSatellitePour,
  providerCta,
  reviewer01,
  reviewer02,
  reviewer03,
  reviewer04,
  reviewer05,
} as const;

export type ImageKey = keyof typeof images;
