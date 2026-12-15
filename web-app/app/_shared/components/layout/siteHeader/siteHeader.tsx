'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';
import { BrandLogo } from '@/app/_shared/components/layout/brandLogo/brandLogo';
import { MobileMenu } from '@/app/_shared/components/layout/siteHeader/mobileMenu';
import { CtaLink } from '@/app/_shared/components/ui/ctaLink/ctaLink';
import { ROUTES } from '@/app/_shared/lib/config/routes';
import { MAIN_NAV } from '@/app/_shared/lib/config/site';
import styles from './siteHeader.module.scss';

/** Is this nav link the page we are on? Query strings are ignored. */
const isCurrent = (pathname: string, href: string) => {
  const path = href.split(/[?#]/)[0];
  return path === pathname || (path !== '/' && pathname.startsWith(`${path}/`));
};

export const SiteHeader = () => {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    // While it sits over a dark hero (`data-hero-ink`), the bar takes the dark
    // palette even in light theme; globals.css applies it through this flag.
    <header
      className={[styles.header, scrolled ? styles['header--scrolled'] : '']
        .filter(Boolean)
        .join(' ')}
      data-over-hero={!scrolled && !menuOpen ? '' : undefined}
    >
      <div className={`container ${styles.bar}`}>
        <BrandLogo />

        <nav aria-label="Main" className={styles.nav}>
          <ul>
            {MAIN_NAV.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className={styles.navLink}
                  aria-current={isCurrent(pathname, link.href) ? 'page' : undefined}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.actions}>
          <Link href={ROUTES.login} className={styles.signIn}>
            Sign In
          </Link>
          <CtaLink href={ROUTES.register}>Get Started</CtaLink>
        </div>

        <button
          type="button"
          className={styles.menuButton}
          aria-label="Open menu"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={() => setMenuOpen(true)}
        >
          <Menu size={22} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>

      <MobileMenu
        open={menuOpen}
        pathname={pathname}
        onClose={closeMenu}
      />
    </header>
  );
};
