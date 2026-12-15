import Link from 'next/link';
import { BrandLogo } from '@/app/_shared/components/layout/brandLogo/brandLogo';
import {
  BackToTopButton,
  CookieSettingsButton,
  ThemeSwitch,
} from '@/app/_shared/components/layout/siteFooter/footerButtons';
import { Eyebrow } from '@/app/_shared/components/marketing/eyebrow/eyebrow';
import {
  FacebookIcon,
  InstagramIcon,
} from '@/app/_shared/components/ui/brandIcons/brandIcons';
import { ROUTES } from '@/app/_shared/lib/config/routes';
import {
  FOOTER_BOTTOM_LINKS,
  FOOTER_COLUMNS,
  SITE,
} from '@/app/_shared/lib/config/site';
import styles from './siteFooter.module.scss';

export const SiteFooter = () => (
  // The footer is dark in both themes, as on the live site.
  <footer className={['dark', styles.footer].join(' ')}>
    <div className={`container ${styles.main}`}>
      <div className={styles.brand}>
        <BrandLogo size="sm" />
        <p className={styles.blurb}>{SITE.description}</p>
        <div className={styles.social}>
          <a
            href={SITE.social.instagram}
            className={styles.socialLink}
            aria-label="Bachi on Instagram"
            target="_blank"
            rel="noopener noreferrer"
          >
            <InstagramIcon />
          </a>
          <a
            href={SITE.social.facebook}
            className={styles.socialLink}
            aria-label="Bachi on Facebook"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FacebookIcon />
          </a>
        </div>
      </div>

      <nav aria-label="Footer" className={styles.columns}>
        {FOOTER_COLUMNS.map((column) => (
          <div key={column.heading} className={styles.column}>
            <Eyebrow tone="gold" className={styles.columnHeading}>
              {column.heading}
            </Eyebrow>
            <ul>
              {column.links.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className={styles.columnLink}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </div>

    <div className={styles.bottom}>
      <div className={`container ${styles.bottomBar}`}>
        <p className={styles.copyright}>
          © {new Date().getFullYear()} Bachi. All rights reserved.
        </p>
        <BackToTopButton />
        <div className={styles.bottomLinks}>
          {FOOTER_BOTTOM_LINKS.map((link) => (
            <Link key={link.label} href={link.href} className={styles.bottomLink}>
              {link.label}
            </Link>
          ))}
          <CookieSettingsButton />
          <Link href={ROUTES.help} className={styles.bottomLink}>
            Help
          </Link>
          <ThemeSwitch />
        </div>
      </div>
    </div>
  </footer>
);
