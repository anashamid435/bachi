import Image from 'next/image';
import type { StaticImageData } from 'next/image';
import type { CSSProperties, ReactNode } from 'react';
import { Eyebrow } from '@/app/_shared/components/marketing/eyebrow/eyebrow';
import { Reveal } from '@/app/_shared/components/marketing/pageParts/reveal/reveal';
import styles from './pageBanner.module.scss';

interface PageBannerProps {
  eyebrow: string;
  /** The white part of the headline. */
  title: ReactNode;
  /** The pale-gold part of the headline, after the title. */
  accent?: ReactNode;
  /** Put the accent on its own line (and widen the measure to 30ch). */
  accentOnNewLine?: boolean;
  /** Headline measure in `ch`. Defaults to 17, or 30 with accentOnNewLine. */
  titleMeasure?: number;
  body?: ReactNode;
  image: StaticImageData;
  /** Empty by default: the photo is decorative. */
  imageAlt?: string;
  /** Actions under the body, e.g. a pair of CtaLinks. */
  children?: ReactNode;
}

/**
 * The photo banner at the top of a public page. It slides up under the
 * transparent header and always renders in the dark palette, so it reads the
 * same in light theme.
 */
export const PageBanner = ({
  eyebrow,
  title,
  accent,
  accentOnNewLine = false,
  titleMeasure,
  body,
  image,
  imageAlt = '',
  children,
}: PageBannerProps) => {
  const measure = titleMeasure
    ? ({ '--banner-measure': `${titleMeasure}ch` } as CSSProperties)
    : undefined;

  return (
    <section className={['dark', styles.banner].join(' ')} data-hero-ink>
      <div className={styles.backdrop}>
        <Image
          src={image}
          alt={imageAlt}
          fill
          priority
          sizes="100vw"
          placeholder="blur"
          className={styles.backdropImage}
        />
      </div>
      <span className={styles.scrim} aria-hidden="true" />
      <span className={styles.ground} aria-hidden="true" />
      <span className={styles.grain} aria-hidden="true" />

      <div className={['container', styles.inner].join(' ')}>
        <Reveal>
          <Eyebrow tone="gold">{eyebrow}</Eyebrow>
        </Reveal>
        <Reveal variant="clip" delay={60}>
          <h1
            className={[styles.title, accentOnNewLine ? styles.titleSplit : '']
              .filter(Boolean)
              .join(' ')}
            style={measure}
          >
            {title}
            {accent && (
              <>
                {' '}
                <em className={styles.accent}>{accent}</em>
              </>
            )}
          </h1>
        </Reveal>
        {body && (
          <Reveal delay={120}>
            <p className={styles.body}>{body}</p>
          </Reveal>
        )}
        {children && (
          <Reveal delay={180} className={styles.actions}>
            {children}
          </Reveal>
        )}
      </div>
    </section>
  );
};
