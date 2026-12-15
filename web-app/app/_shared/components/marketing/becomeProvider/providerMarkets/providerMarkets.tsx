import { MapPin } from 'lucide-react';
import { PROVIDER_MARKETS } from '@/app/_shared/components/marketing/becomeProvider/providerContent';
import { ProviderHeading } from '@/app/_shared/components/marketing/becomeProvider/providerHeading/providerHeading';
import { Reveal } from '@/app/_shared/components/marketing/pageParts/reveal/reveal';
import styles from './providerMarkets.module.scss';

const STATUS_LABEL = { live: 'Booking now', soon: 'Coming soon' } as const;

const liveCount = PROVIDER_MARKETS.filter((market) => market.status === 'live').length;
const soonCount = PROVIDER_MARKETS.length - liveCount;

/** "Where You Can Book Right Now": a tally, then a card per area with its status. */
export const ProviderMarkets = () => (
  <section id="markets" className={styles.section} aria-labelledby="markets-title">
    <div className="container">
      <Reveal>
        <ProviderHeading
          id="markets-title"
          eyebrow="Areas we serve"
          title="Where You Can Book Right Now"
          lede="Providers set their own service area, and it is shown on their profile. Travel outside it is itemised on the booking rather than absorbed."
        />
      </Reveal>

      <Reveal className={styles.summary}>
        <p className={styles.tally}>
          <span className={styles.tallyDot} aria-hidden="true" />
          <span>
            <strong className={styles.tallyValue}>{liveCount}</strong> booking now
          </span>
        </p>
        <span className={styles.tallyRule} aria-hidden="true" />
        <p className={styles.tally}>
          <span
            className={[styles.tallyDot, styles.tallyDotSoon].join(' ')}
            aria-hidden="true"
          />
          <span>
            <strong className={styles.tallyValue}>{soonCount}</strong> opening next
          </span>
        </p>
      </Reveal>

      <ul className={styles.markets}>
        {PROVIDER_MARKETS.map(({ name, status, featured, body }, index) => (
          <Reveal
            key={name}
            as="li"
            delay={index * 80}
            className={[
              styles.market,
              featured ? styles.marketFeature : '',
              status === 'soon' ? styles.marketSoon : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <span className={styles.pin} aria-hidden="true">
              <MapPin size={20} strokeWidth={1.5} />
            </span>
            <div className={styles.head}>
              <h3 className={styles.name}>{name}</h3>
              <span
                className={[styles.flag, status === 'live' ? styles.flagLive : '']
                  .filter(Boolean)
                  .join(' ')}
              >
                <span className={styles.flagDot} aria-hidden="true" />
                {STATUS_LABEL[status]}
              </span>
            </div>
            <p className={styles.body}>{body}</p>
          </Reveal>
        ))}
      </ul>
    </div>
  </section>
);
