'use client';

import Link from 'next/link';
import { useCookieConsent } from '@/app/_shared/components/marketing/cookieNotice/cookieConsent';
import { ROUTES } from '@/app/_shared/lib/config/routes';
import { CtaButton } from '@/app/_shared/components/ui/ctaLink/ctaLink';
import styles from './cookieNotice.module.scss';

/** The cookie banner along the bottom of the page. */
export const CookieNotice = () => {
  const { noticeOpen, choose } = useCookieConsent();

  if (!noticeOpen) return null;

  return (
    <section className={styles.notice} aria-labelledby="cookie-notice-title">
      <div className={styles.copy}>
        <h2 id="cookie-notice-title" className={styles.title}>
          Cookies on Bachi
        </h2>
        <p className={styles.body}>
          Bachi always uses the cookies it needs to work, such as keeping you
          signed in. With your OK we also use Google Analytics and PostHog to see
          how people find and use Bachi, so we can make it better. Read more in
          our <Link href={ROUTES.privacy}>Privacy Policy</Link>.
        </p>
      </div>
      <div className={styles.actions}>
        <CtaButton
          variant="outline"
          size="sm"
          withArrow={false}
          onClick={() => choose('declined')}
        >
          Decline
        </CtaButton>
        <CtaButton
          variant="solid"
          size="sm"
          withArrow={false}
          onClick={() => choose('accepted')}
        >
          Accept
        </CtaButton>
      </div>
    </section>
  );
};
