import Image from 'next/image';
import { images } from '@/app/_shared/assets/images';
import { Reveal } from '@/app/_shared/components/marketing/pageParts/reveal/reveal';
import { CtaLink } from '@/app/_shared/components/ui/ctaLink/ctaLink';
import { ROUTES } from '@/app/_shared/lib/config/routes';
import { SITE } from '@/app/_shared/lib/config/site';
import styles from './supportContact.module.scss';

const TITLE = "Still Need a Person? We'd Love to Hear from You.";

const BODY =
  "Whether you're planning your next event or have a question, our team is here to help make it seamless. If it is about a booking that already exists, raise it on the booking itself — the whole thread is there, so we can answer without asking you to explain it twice.";

const ENQUIRIES = [
  'Booking enquiries',
  'Become a provider',
  'Partnerships',
  'Customer support',
] as const;

// The live page spaces the dash in the hours ("9:00am – 9:00pm"); SITE does not.
const HOURS = SITE.supportHours.replace('–', ' – ');

/**
 * "Still Need a Person?": email, hours, what we help with, an apply link and
 * the team photo. Closes the help and provider pages.
 */
export const SupportContact = () => (
  <section id="contact" className={styles.contact} aria-labelledby="contact-title">
    <div className={['container', styles.inner].join(' ')}>
      <div className={styles.copy}>
        <Reveal>
          <h2 id="contact-title" className={styles.title}>
            {TITLE}
          </h2>
          <p className={styles.body}>{BODY}</p>
        </Reveal>

        <Reveal delay={80}>
          <dl className={styles.details}>
            <div className={styles.detail}>
              <dt className={styles.label}>Email</dt>
              <dd className={styles.value}>
                <a href={`mailto:${SITE.supportEmail}`} className={styles.email}>
                  {SITE.supportEmail}
                </a>
              </dd>
            </div>
            <div className={styles.detail}>
              <dt className={styles.label}>Hours</dt>
              <dd className={styles.value}>{HOURS}</dd>
            </div>
            <div className={styles.detail}>
              <dt className={styles.label}>What we can help with</dt>
              <dd className={styles.enquiryValue}>
                <ul className={styles.enquiries}>
                  {ENQUIRIES.map((enquiry) => (
                    <li key={enquiry} className={styles.enquiry}>
                      {enquiry}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
          <CtaLink href={ROUTES.register} variant="outline">
            Apply to Take Bookings
          </CtaLink>
        </Reveal>
      </div>

      <Reveal variant="scale" className={styles.frame}>
        <Image
          src={images.editorialContact}
          alt="The Bachi team coordinating a booking"
          fill
          placeholder="blur"
          sizes="(min-width: 1024px) 40vw, 100vw"
          className={styles.photo}
        />
      </Reveal>
    </div>
  </section>
);
