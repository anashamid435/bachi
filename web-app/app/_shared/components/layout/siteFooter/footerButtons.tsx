'use client';

import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import { Moon, Sun } from 'lucide-react';
import { useIsClient } from '@/app/_shared/lib/hooks/useIsClient';
import { useCookieConsent } from '@/app/_shared/components/marketing/cookieNotice/cookieConsent';
import styles from './siteFooter.module.scss';

/** Has the page scrolled further than one screen? As on the live site. */
const useScrolledPastScreen = () => {
  const [past, setPast] = useState(false);

  useEffect(() => {
    const update = () => setPast(window.scrollY > window.innerHeight);
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return past;
};

/** Scrolls back to the top of the page; shows once the page has scrolled a screen. */
export const BackToTopButton = () => {
  const visible = useScrolledPastScreen();
  return (
    <button
      type="button"
      className={styles.backToTop}
      hidden={!visible}
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
    >
      {/* The site's arrow, turned to point up. */}
      <span className={styles.backToTopIcon} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" focusable="false">
          <path d="M4 12h15" />
          <path d="m13 6 6 6-6 6" />
        </svg>
      </span>
      Back to Top
    </button>
  );
};

/** Opens the cookie notice again so the choice can be changed. */
export const CookieSettingsButton = () => {
  const { openSettings } = useCookieConsent();
  return (
    <button type="button" className={styles.bottomLink} onClick={openSettings}>
      Cookie settings
    </button>
  );
};

/** Switches between the dark (default) and light themes. */
export const ThemeSwitch = () => {
  const { resolvedTheme, setTheme } = useTheme();
  const isClient = useIsClient();

  const isDark = !isClient || resolvedTheme !== 'light';
  const label = isDark ? 'Switch to light theme' : 'Switch to dark theme';

  return (
    <button
      type="button"
      className={styles.themeSwitch}
      aria-label={label}
      title={label}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
    >
      {isDark ? (
        <Sun size={16} strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <Moon size={16} strokeWidth={1.75} aria-hidden="true" />
      )}
    </button>
  );
};
