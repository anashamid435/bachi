import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import styles from './ctaLink.module.scss';

type CtaVariant = 'solid' | 'outline' | 'neutral';
type CtaSize = 'sm' | 'md' | 'lg';

interface CtaCommonProps {
  children: ReactNode;
  variant?: CtaVariant;
  size?: CtaSize;
  /** The round arrow beside the pill. On by default, as across the site. */
  withArrow?: boolean;
  fullWidth?: boolean;
  className?: string;
}

interface CtaLinkProps extends CtaCommonProps {
  href: string;
  external?: boolean;
}

interface CtaButtonProps
  extends CtaCommonProps,
    Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'className'> {
  ref?: Ref<HTMLButtonElement>;
}

const groupClass = ({
  variant = 'solid',
  size = 'md',
  withArrow = true,
  fullWidth,
  className,
}: CtaCommonProps) =>
  [
    styles.cta,
    styles[`cta--${variant}`],
    styles[`cta--${size}`],
    withArrow ? '' : styles['cta--noArrow'],
    fullWidth ? styles['cta--full'] : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M5 12h13M13 6l6 6-6 6"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * The label and the arrow are each drawn twice, one above the other; on hover
 * both roll up to the second copy. Screen readers hear the label once.
 */
const CtaInner = ({ children, withArrow = true }: CtaCommonProps) => (
  <>
    <span className={styles.pill}>
      <span className={styles.roll}>{children}</span>
      <span className={styles.roll} aria-hidden="true">
        {children}
      </span>
    </span>
    {withArrow && (
      <span className={styles.arrow} aria-hidden="true">
        <span className={styles.roll}>
          <Arrow />
        </span>
        <span className={styles.roll}>
          <Arrow />
        </span>
      </span>
    )}
  </>
);

/** A pill-shaped link with the round arrow beside it: the site's call to action. */
export const CtaLink = ({ href, external, ...props }: CtaLinkProps) =>
  external ? (
    <a
      href={href}
      className={groupClass(props)}
      target="_blank"
      rel="noopener noreferrer"
    >
      <CtaInner {...props} />
    </a>
  ) : (
    <Link href={href} className={groupClass(props)}>
      <CtaInner {...props} />
    </Link>
  );

/** The same call to action as a button, for forms and actions. */
export const CtaButton = ({
  children,
  variant,
  size,
  withArrow,
  fullWidth,
  className,
  ref,
  type = 'button',
  ...rest
}: CtaButtonProps) => (
  <button
    ref={ref}
    type={type}
    className={groupClass({ children, variant, size, withArrow, fullWidth, className })}
    {...rest}
  >
    <CtaInner withArrow={withArrow}>{children}</CtaInner>
  </button>
);
