import Image from 'next/image';
import { images } from '@/app/_shared/assets/images';
import { PROVIDER_STEPS } from '@/app/_shared/components/marketing/becomeProvider/providerContent';
import { ProviderHeading } from '@/app/_shared/components/marketing/becomeProvider/providerHeading/providerHeading';
import { Reveal } from '@/app/_shared/components/marketing/pageParts/reveal/reveal';
import styles from './providerSteps.module.scss';

/**
 * "From Application to Payout": four numbered steps beside a sticky photo.
 * Carries id="payouts", the target of ROUTES.providerPayouts.
 */
export const ProviderSteps = () => (
  <section id="payouts" className={styles.section} aria-labelledby="payouts-title">
    <div className={['container', styles.layout].join(' ')}>
      <div className={styles.aside}>
        <Reveal variant="scale" className={styles.frame}>
          <Image
            src={images.editorialProcess}
            alt="A phone showing a confirmed booking on a kitchen counter"
            fill
            placeholder="blur"
            sizes="(min-width: 1024px) 40vw, 100vw"
            className={styles.photo}
          />
        </Reveal>
      </div>

      <div className={styles.content}>
        <Reveal>
          <ProviderHeading
            id="payouts-title"
            eyebrow="Applying"
            title="From Application to Payout"
            lede="Approved providers join the network, take requests with the event details attached, and are paid two to three days after the job is done."
          />
        </Reveal>
        <ol className={styles.steps}>
          {PROVIDER_STEPS.map(({ title, body }, index) => (
            <Reveal key={title} as="li" delay={index * 80} className={styles.step}>
              <span className={styles.number} aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <div className={styles.stepText}>
                <h3 className={styles.stepTitle}>{title}</h3>
                <p className={styles.stepBody}>{body}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </div>
  </section>
);
