import Link from 'next/link';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { Eyebrow } from '@/app/_shared/components/marketing/eyebrow/eyebrow';
import { HeroCollage } from '@/app/_shared/components/marketing/home/heroCollage/heroCollage';
import { HeroSearch } from '@/app/_shared/components/marketing/home/heroSearch/heroSearch';
import { Reveal } from '@/app/_shared/components/marketing/pageParts/reveal/reveal';
import { ROUTES } from '@/app/_shared/lib/config/routes';
import styles from './hero.module.scss';

const ASSURANCES = [
  'Every provider reviewed before listing',
  'Card authorized, charged only on acceptance',
  'Payment held until after your event',
];

/**
 * The top of the home page: headline, search panel and photo collage.
 * Carries the global `dark` class, so it reads ink-and-gold in both themes.
 */
export const Hero = () => (
  <section
    className={['dark', styles.hero].join(' ')}
    aria-labelledby="home-hero-title"
    data-hero-ink
  >
    <span className={styles.backdrop} aria-hidden="true" />
    <span className={styles.grain} aria-hidden="true" />

    <div className={['container', styles.inner].join(' ')}>
      <div className={styles.copy}>
        <Reveal variant="fade" className={styles.slogan}>
          <Eyebrow tone="gold" withSparkle={false}>
            Your Event. Handled.
          </Eyebrow>
        </Reveal>
        <h1 id="home-hero-title" className={styles.title}>
          <Reveal as="span" variant="clip" delay={60}>
            Cook, Spin, Pour or Shoot.
          </Reveal>{' '}
          <Reveal as="span" variant="clip" delay={140}>
            <em className={styles.accent}>We’ll Handle the Rest.</em>
          </Reveal>
        </h1>
        <Reveal delay={300}>
          <p className={styles.lede}>
            Tell us what your event needs. Compare vetted providers, see the whole price before
            you pay, and book in a few minutes.
          </p>
        </Reveal>
      </div>

      <Reveal variant="scale" delay={160} className={styles.collage}>
        <HeroCollage />
      </Reveal>

      <Reveal delay={380} className={styles.search}>
        <HeroSearch />
      </Reveal>

      <Reveal variant="fade" className={styles.footerRow}>
        <ul className={styles.assurances}>
          {ASSURANCES.map((line) => (
            <li key={line} className={styles.assurance}>
              <ShieldCheck size={16} strokeWidth={1.75} aria-hidden="true" />
              {line}
            </li>
          ))}
        </ul>
        <p className={styles.providerLink}>
          <span>Work events for a living?</span>
          <Link href={ROUTES.provider} className={styles.textLink}>
            <span className={styles.textLinkLabel}>Take Bookings on Bachi</span>
            <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </p>
      </Reveal>
    </div>
  </section>
);
