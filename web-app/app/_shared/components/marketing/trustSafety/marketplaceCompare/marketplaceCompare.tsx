import { ComparePanel } from '@/app/_shared/components/marketing/trustSafety/marketplaceCompare/comparePanel';
import { Reveal } from '@/app/_shared/components/marketing/pageParts/reveal/reveal';
import { SectionHeading } from '@/app/_shared/components/marketing/sectionHeading/sectionHeading';
import styles from './marketplaceCompare.module.scss';

/** "A Curated Marketplace, Not a Directory": five points, flipped by a switch. */
export const MarketplaceCompare = () => (
  <section className={styles.section}>
    <span className={styles.ground} aria-hidden="true" />
    <div className="container">
      <Reveal>
        <SectionHeading
          eyebrow="Why Bachi"
          title="A Curated Marketplace, Not a Directory"
          lede="Five things a marketplace can be judged on. Flip the switch to see what each one looks like on a directory, and what it looks like here."
        />
      </Reveal>
      <Reveal className={styles.panelSlot}>
        <ComparePanel />
      </Reveal>
    </div>
  </section>
);
