import Image from 'next/image';
import { images } from '@/app/_shared/assets/images';
import { Reveal } from '@/app/_shared/components/marketing/pageParts/reveal/reveal';
import { SectionHeading } from '@/app/_shared/components/marketing/sectionHeading/sectionHeading';
import styles from './whatYouDo.module.scss';

const STEPS = [
  {
    title: 'Tell Us About Your Event',
    body: 'Your date, your location, your guest count and what you are planning. Browse by service or search across everything — either way you land on providers who actually cover your area.',
  },
  {
    title: 'Get Matched with the Right Professionals',
    body: 'Compare providers on their packages, their rates and their reviews. Every profile shows the whole price of a package before you send anything.',
  },
  {
    title: 'Confirm Your Booking',
    body: 'Send the request with your card attached. It is authorized, not charged. The provider answers within 24 hours, and the booking is confirmed the moment they accept.',
  },
  {
    title: 'Enjoy the Experience',
    body: 'Your provider arrives, the evening runs, and your payment is released to them afterwards. Everything agreed along the way stays on the booking.',
  },
] as const;

const TITLE = 'What You Do';

/** The customer's four steps beside a sticky photo. */
export const WhatYouDo = () => (
  <section className={styles.section}>
    <div className={['container', styles.layout].join(' ')}>
      <div className={styles.aside}>
        <Reveal variant="scale" className={styles.frame}>
          <Image
            src={images.editorialProcess}
            alt="A phone showing a confirmed booking on a kitchen counter"
            fill
            sizes="(min-width: 1024px) 40vw, 100vw"
            placeholder="blur"
            className={styles.image}
          />
        </Reveal>
      </div>

      <div className={styles.content}>
        <Reveal>
          <SectionHeading
            eyebrow="Your side of it"
            title={TITLE}
            lede="Four steps, and none of them happen on the phone."
          />
        </Reveal>
        <ol className={styles.steps} aria-label={TITLE}>
          {STEPS.map((step, index) => (
            <Reveal as="li" key={step.title} delay={index * 70} className={styles.step}>
              <span className={styles.number}>{String(index + 1).padStart(2, '0')}</span>
              <div className={styles.stepText}>
                <h3 className={styles.stepTitle}>{step.title}</h3>
                <p className={styles.stepBody}>{step.body}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </div>
  </section>
);
