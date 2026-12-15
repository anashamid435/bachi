import Image from 'next/image';
import { images } from '@/app/_shared/assets/images';
import { BenefitList } from '@/app/_shared/components/marketing/becomeProvider/providerBenefits/benefitList';
import { ProviderHeading } from '@/app/_shared/components/marketing/becomeProvider/providerHeading/providerHeading';
import { Reveal } from '@/app/_shared/components/marketing/pageParts/reveal/reveal';
import styles from './providerBenefits.module.scss';

/** "What a Bachi Listing Gets You": the benefit rows beside a chef photo. */
export const ProviderBenefits = () => (
  <section className={styles.section} aria-labelledby="benefits-title">
    <div className="container">
      <Reveal>
        <ProviderHeading
          id="benefits-title"
          eyebrow="Why join"
          title="What a Bachi Listing Gets You"
          lede="Bachi is building a growing marketplace of hospitality professionals across premium markets. Listing is free; we earn a commission on completed bookings and nothing before that."
        />
      </Reveal>

      <div className={styles.layout}>
        <Reveal>
          <BenefitList />
        </Reveal>
        <Reveal variant="scale" className={styles.frame}>
          <Image
            src={images.editorialProvider}
            alt="A chef checking their bookings after service"
            fill
            placeholder="blur"
            sizes="(min-width: 1024px) 36vw, 100vw"
            className={styles.photo}
          />
        </Reveal>
      </div>
    </div>
  </section>
);
