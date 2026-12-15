import Image from 'next/image';
import type { ReactNode } from 'react';
import { images } from '@/app/_shared/assets/images';
import { Reveal } from '@/app/_shared/components/marketing/pageParts/reveal/reveal';
import { CtaLink } from '@/app/_shared/components/ui/ctaLink/ctaLink';
import { ROUTES } from '@/app/_shared/lib/config/routes';
import styles from './closingCta.module.scss';

interface ClosingCtaProps {
  /** Drop the space above the panel, when the section before has its own ground. */
  flush?: boolean;
  title?: ReactNode;
  /** The pale-gold half of the headline. */
  accent?: ReactNode;
  body?: ReactNode;
  /** Replaces the default "Browse Providers" / "Create an Account" pair. */
  actions?: ReactNode;
}

const DefaultActions = () => (
  <>
    <CtaLink href={ROUTES.providers} size="lg">
      Browse Providers
    </CtaLink>
    <CtaLink href={ROUTES.register} size="lg" variant="outline">
      Create an Account
    </CtaLink>
  </>
);

/** The full-bleed photo panel with the closing call to action. Always dark. */
export const ClosingCta = ({
  flush = false,
  title = 'Cook, Spin, Pour or Shoot.',
  accent = 'We’ll Handle the Rest.',
  body = 'Search is free, and your card is only authorized once you send a booking request.',
  actions,
}: ClosingCtaProps) => (
  <section className={[styles.section, flush ? styles.flush : ''].filter(Boolean).join(' ')}>
    <div className={['dark', styles.panel].join(' ')}>
      <div className={styles.backdrop}>
        <Image
          src={images.closing}
          alt=""
          fill
          sizes="100vw"
          placeholder="blur"
          className={styles.image}
        />
      </div>
      <span className={styles.scrim} aria-hidden="true" />

      <div className={styles.inner}>
        <Reveal variant="scale">
          <span className={styles.sparkle} aria-hidden="true" />
        </Reveal>
        <Reveal variant="clip" delay={80}>
          <h2 className={styles.title}>
            {title} <em className={styles.accent}>{accent}</em>
          </h2>
        </Reveal>
        <Reveal delay={160}>
          <p className={styles.body}>{body}</p>
        </Reveal>
        <Reveal delay={240} className={styles.actions}>
          {actions ?? <DefaultActions />}
        </Reveal>
      </div>
    </div>
  </section>
);
