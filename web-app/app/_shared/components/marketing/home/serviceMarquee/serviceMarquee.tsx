import { Sparkle } from 'lucide-react';
import { SERVICE_AREAS } from '@/app/_shared/lib/config/site';
import styles from './serviceMarquee.module.scss';

const SERVICES = ['Private chefs', 'DJs'];

interface MarqueeTrackProps {
  /** The second copy only exists to close the loop, so it is hidden from assistive tech. */
  duplicate?: boolean;
}

const MarqueeTrack = ({ duplicate = false }: MarqueeTrackProps) => (
  <ul className={styles.track} aria-hidden={duplicate || undefined}>
    {SERVICES.map((service) => (
      <li key={service} className={styles.item}>
        <Sparkle className={styles.sparkle} size={10} strokeWidth={0} aria-hidden="true" />
        {service}
      </li>
    ))}
    {SERVICE_AREAS.map((area, index) => (
      <li key={area} className={[styles.item, styles.area].join(' ')}>
        {index === 0 ? (
          <span className={styles.divider} aria-hidden="true" />
        ) : (
          <Sparkle className={styles.sparkle} size={10} strokeWidth={0} aria-hidden="true" />
        )}
        {area}
      </li>
    ))}
  </ul>
);

/** A slow strip of the services and the places Bachi serves. Always dark. */
export const ServiceMarquee = () => (
  <section className={['dark', styles.band].join(' ')} aria-label="Services and service areas">
    <div className={styles.viewport}>
      <MarqueeTrack />
      <MarqueeTrack duplicate />
    </div>
  </section>
);
