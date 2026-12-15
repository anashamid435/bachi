import { Eyebrow } from '@/app/_shared/components/marketing/eyebrow/eyebrow';
import { Reveal } from '@/app/_shared/components/marketing/pageParts/reveal/reveal';
import { DocketPanel } from '@/app/_shared/components/marketing/trustSafety/bookingDocket/docketPanel';
import { CtaLink } from '@/app/_shared/components/ui/ctaLink/ctaLink';
import { ROUTES } from '@/app/_shared/lib/config/routes';
import styles from './bookingDocket.module.scss';

/** "Six Things That Happen to Every Booking": the promises against a sample receipt. */
export const BookingDocket = () => (
  <section className={styles.section}>
    <div className={['container', styles.inner].join(' ')}>
      <div className={styles.aside}>
        <Reveal>
          <Eyebrow className={styles.eyebrow}>The docket</Eyebrow>
          <h2 className={styles.title}>
            Six Things That Happen to <em className={styles.titleAccent}>Every Booking</em>
          </h2>
        </Reveal>
        <Reveal delay={80} className={styles.asideEnd}>
          <p className={styles.asideBody}>
            None of the six is a promise about intentions. Each one is a step that happens, in
            order, whether or not anyone asks for it — pick one to see where in your booking it
            applies.
          </p>
          <CtaLink href={ROUTES.help} variant="outline">
            Read the Help Centre
          </CtaLink>
        </Reveal>
      </div>

      <Reveal className={styles.panelSlot}>
        <DocketPanel />
      </Reveal>
    </div>
  </section>
);
