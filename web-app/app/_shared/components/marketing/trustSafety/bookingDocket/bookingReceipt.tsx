import { SAMPLE_BOOKING } from '@/app/_shared/components/marketing/trustSafety/bookingDocket/docketData';
import type { DocketMark } from '@/app/_shared/components/marketing/trustSafety/bookingDocket/docketData';
import { formatUsd } from '@/app/_shared/lib/utils/formatMoney';
import styles from './bookingReceipt.module.scss';

interface BookingReceiptProps {
  /** The part of the receipt to highlight. */
  mark: DocketMark;
  stamp: string;
}

const TOTAL_CENTS = SAMPLE_BOOKING.lines.reduce((sum, line) => sum + line.cents, 0);

/**
 * The itemised sample booking, printed as a till receipt. Decorative: the
 * selected promise is described in text beside it, so it is hidden from
 * assistive tech. Always dark.
 */
export const BookingReceipt = ({ mark, stamp }: BookingReceiptProps) => (
  <div className={styles.wrap}>
    <div className={['dark', styles.docket].join(' ')} aria-hidden="true">
      <div className={styles.head}>
        <p className={styles.brand}>Bachi</p>
        <p className={styles.reference}>Booking {SAMPLE_BOOKING.reference}</p>
      </div>

      <dl className={styles.meta} data-marked={mark === 'meta'}>
        <div className={styles.metaRow}>
          <dt>When</dt>
          <dd className={styles.figures}>{SAMPLE_BOOKING.when}</dd>
        </div>
        <div className={styles.metaRow}>
          <dt>What</dt>
          <dd>{SAMPLE_BOOKING.what}</dd>
        </div>
        <div className={styles.metaRow} data-marked={mark === 'who'}>
          <dt>Who</dt>
          <dd>{SAMPLE_BOOKING.who}</dd>
        </div>
      </dl>

      <ul className={styles.lines} data-marked={mark === 'lines'}>
        {SAMPLE_BOOKING.lines.map((line) => (
          <li key={line.label} className={styles.line}>
            <span>{line.label}</span>
            <span className={styles.figures}>{formatUsd(line.cents)}</span>
          </li>
        ))}
      </ul>

      <p className={styles.total} data-marked={mark === 'total'}>
        <span>Total before you pay</span>
        <span className={[styles.figures, styles.totalAmount].join(' ')}>
          {formatUsd(TOTAL_CENTS)}
        </span>
      </p>

      {/* Keyed so the stamp thumps down again each time it changes. */}
      <span key={stamp} className={styles.stamp}>
        {stamp}
      </span>
      <p className={styles.foot}>Nothing settles on this card until the provider accepts.</p>
    </div>
  </div>
);
