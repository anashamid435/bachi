'use client';

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { ArrowRight, X } from 'lucide-react';
import { BrandLogo } from '@/app/_shared/components/layout/brandLogo/brandLogo';
import { CtaLink } from '@/app/_shared/components/ui/ctaLink/ctaLink';
import { ROUTES } from '@/app/_shared/lib/config/routes';
import { MOBILE_NAV } from '@/app/_shared/lib/config/site';
import styles from './mobileMenu.module.scss';

interface MobileMenuProps {
  open: boolean;
  pathname: string;
  onClose: () => void;
}

/** Full-screen menu for phones and tablets, portalled to <body>. */
export const MobileMenu = ({ open, pathname, onClose }: MobileMenuProps) => {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      id="mobile-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      className={styles.panel}
    >
      <div className={styles.top}>
        <BrandLogo />
        <button
          ref={closeRef}
          type="button"
          className={styles.close}
          aria-label="Close menu"
          onClick={onClose}
        >
          <X size={20} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="Menu">
        <ol className={styles.list}>
          {MOBILE_NAV.map((link, index) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className={styles.link}
                aria-current={pathname === link.href.split('?')[0] ? 'page' : undefined}
                onClick={onClose}
              >
                <span className={styles.number}>
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className={styles.label}>{link.label}</span>
                <ArrowRight size={18} strokeWidth={1.5} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ol>
      </nav>

      <div className={styles.footer}>
        <Link href={ROUTES.login} className={styles.signIn} onClick={onClose}>
          Sign In
        </Link>
        <CtaLink href={ROUTES.register} size="lg" fullWidth>
          Get Started
        </CtaLink>
      </div>
    </div>,
    document.body,
  );
};
