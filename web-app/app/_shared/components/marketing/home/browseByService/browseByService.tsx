import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ChefHat, Disc3 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { StaticImageData } from 'next/image';
import { images } from '@/app/_shared/assets/images';
import { Reveal } from '@/app/_shared/components/marketing/pageParts/reveal/reveal';
import { SectionHeading } from '@/app/_shared/components/marketing/sectionHeading/sectionHeading';
import { CtaLink } from '@/app/_shared/components/ui/ctaLink/ctaLink';
import { ROUTES } from '@/app/_shared/lib/config/routes';
import styles from './browseByService.module.scss';

interface ServiceTile {
  name: string;
  tagline: string;
  href: string;
  icon: LucideIcon;
  photo: StaticImageData;
  alt: string;
}

const SERVICES: ServiceTile[] = [
  {
    name: 'Private Chefs',
    tagline: 'Tasting menus, family-style dinners, full service at home',
    href: ROUTES.category('chef'),
    icon: ChefHat,
    photo: images.categoryChef,
    alt: 'Two chefs plating a dish in a restaurant kitchen',
  },
  {
    name: 'DJs',
    tagline: 'Sets, sound and lighting for any room size',
    href: ROUTES.category('dj'),
    icon: Disc3,
    photo: images.categoryDj,
    alt: 'A DJ mixing at the decks under a spotlight',
  },
];

/** "2 Ways to Bring Your Event to Life": one tall photo card per service. */
export const BrowseByService = () => (
  <section className={styles.section} aria-labelledby="home-services-title">
    <div className="container">
      <Reveal>
        <SectionHeading
          id="home-services-title"
          eyebrow="Browse by service"
          title={
            <>
              2 Ways to Bring
              <br />
              Your Event to Life
            </>
          }
          lede="Every service has a page of its own — what a booking includes, what people book it for, and who is available."
          action={
            <CtaLink href={ROUTES.categories} variant="neutral" size="lg" withArrow={false}>
              See All Services
            </CtaLink>
          }
        />
      </Reveal>

      <ul className={styles.grid}>
        {SERVICES.map(({ name, tagline, href, icon: Icon, photo, alt }, index) => (
          <Reveal as="li" key={name} delay={index * 80} className={styles.tile}>
            <Image
              src={photo}
              alt={alt}
              fill
              placeholder="blur"
              sizes="(min-width: 1280px) 17rem, (min-width: 800px) 33vw, 50vw"
              className={styles.photo}
            />
            <span className={styles.scrim} aria-hidden="true" />
            <div className={styles.label}>
              <h3 className={styles.name}>
                <Icon className={styles.icon} size={20} strokeWidth={1.5} aria-hidden="true" />
                <Link href={href} className={styles.link}>
                  {name}
                </Link>
              </h3>
              <p className={styles.tagline}>
                <span>{tagline}</span>
                <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
              </p>
            </div>
          </Reveal>
        ))}
      </ul>
    </div>
  </section>
);
