import { Clock, Search, Sparkle } from 'lucide-react';
import { Reveal } from '@/app/_shared/components/marketing/pageParts/reveal/reveal';
import { SectionHeading } from '@/app/_shared/components/marketing/sectionHeading/sectionHeading';
import styles from './paymentTimeline.module.scss';

const STEPS = [
  {
    icon: Search,
    title: 'Send a Booking Request',
    body: 'Add your card with the request. It is authorized, not charged.',
  },
  {
    icon: Clock,
    title: 'The Provider Answers Within 24 Hours',
    body: 'Accepted, your card is charged. Declined or no reply, nothing is.',
  },
  {
    icon: Sparkle,
    title: 'Your Event, Then Payout',
    body: 'Held through the event, paid out once the 48-hour issue window closes.',
  },
] as const;

/** Authorize, charge on acceptance, pay out after the issue window: three markers on a spine. */
export const PaymentTimeline = () => (
  <section className={styles.section}>
    <div className="container">
      <Reveal>
        <SectionHeading
          align="center"
          eyebrow="Your money"
          title="What Happens to Your Payment, Step by Step"
          lede="Nothing settles on your card until a provider has said yes to your date."
        />
      </Reveal>

      <div className={styles.track}>
        <span className={styles.spine} aria-hidden="true">
          <span className={styles.progress} />
        </span>
        <ol className={styles.steps}>
          {STEPS.map(({ icon: Icon, title, body }, index) => (
            <Reveal as="li" key={title} className={styles.step}>
              <div className={styles.marker} aria-hidden="true">
                <span className={styles.markerRing} />
                <Icon className={styles.markerIcon} size={24} strokeWidth={1.6} />
              </div>
              <div className={styles.content}>
                <span className={styles.number}>{String(index + 1).padStart(2, '0')}</span>
                <h3 className={styles.stepTitle}>{title}</h3>
                <p className={styles.stepBody}>{body}</p>
                {index === STEPS.length - 1 && (
                  <p className={styles.closer}>
                    <span className={styles.sparkle} aria-hidden="true" />
                    That is the whole of it.
                  </p>
                )}
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </div>
  </section>
);
