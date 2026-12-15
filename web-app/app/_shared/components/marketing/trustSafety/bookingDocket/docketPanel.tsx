'use client';

import { useId, useState } from 'react';
import { BookingReceipt } from '@/app/_shared/components/marketing/trustSafety/bookingDocket/bookingReceipt';
import { DOCKET_PROMISES } from '@/app/_shared/components/marketing/trustSafety/bookingDocket/docketData';
import { DocketTabs } from '@/app/_shared/components/marketing/trustSafety/bookingDocket/docketTabs';
import styles from './bookingDocket.module.scss';

/** The receipt and the six promises; picking a promise marks its part of the receipt. */
export const DocketPanel = () => {
  const [selected, setSelected] = useState(0);
  const idBase = useId();
  const promise = DOCKET_PROMISES[selected];

  return (
    <div className={styles.panel}>
      <BookingReceipt mark={promise.mark} stamp={promise.stamp} />
      <DocketTabs selected={selected} onSelect={setSelected} idBase={idBase} />
    </div>
  );
};
