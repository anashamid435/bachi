import Link from 'next/link';
import type { CSSProperties } from 'react';
import { images } from '@/app/_shared/assets/images';
import { ROUTES } from '@/app/_shared/lib/config/routes';
import styles from './brandLogo.module.scss';

interface BrandLogoProps {
  size?: 'sm' | 'md';
  className?: string;
}

/** The wordmark file, used as a mask so the logo takes the `--logo-fill` colour. */
const markStyle = {
  '--logo-mask': `url(${images.bachiLogo.src})`,
} as CSSProperties;

/**
 * The script wordmark. Gold (#F9D5A4) on dark ground and ink (#0D0D0C) on light,
 * following `--logo-fill`, so it changes with the theme and inside dark sections.
 */
export const BrandLogo = ({ size = 'md', className }: BrandLogoProps) => (
  <Link
    href={ROUTES.home}
    aria-label="Bachi home"
    className={[styles.logo, styles[`logo--${size}`], className]
      .filter(Boolean)
      .join(' ')}
  >
    <span className={styles.mark} style={markStyle} aria-hidden="true" />
  </Link>
);
