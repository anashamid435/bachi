import Image from 'next/image';
import { images } from '@/app/_shared/assets/images';
import styles from './heroCollage.module.scss';

/**
 * The main hero photo with two small framed photos pinned to its corners.
 * On phones only the main photo shows, dimmed, behind the headline.
 */
export const HeroCollage = () => (
  <div className={styles.collage}>
    <div className={styles.primary}>
      <Image
        src={images.heroPrimary}
        alt="A private chef finishing a plate at a home dinner party"
        fill
        priority
        placeholder="blur"
        sizes="(min-width: 1024px) 28vw, 100vw"
        className={styles.photo}
      />
    </div>

    <div className={[styles.satellite, styles.satelliteHigh].join(' ')}>
      <div className={styles.satelliteFrame}>
        <Image
          src={images.heroSatelliteBooth}
          alt="A DJ playing at a rooftop event"
          fill
          loading="eager"
          placeholder="blur"
          sizes="12rem"
          className={styles.photo}
        />
      </div>
    </div>

    <div className={[styles.satellite, styles.satelliteLow].join(' ')}>
      <div className={styles.satelliteFrame}>
        <Image
          src={images.heroSatellitePour}
          alt="A bartender straining a cocktail at a private event"
          fill
          loading="eager"
          placeholder="blur"
          sizes="12rem"
          className={styles.photo}
        />
      </div>
    </div>
  </div>
);
