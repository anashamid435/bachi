import { FileText, LifeBuoy, Lock, MessageSquare, ReceiptText, ShieldCheck } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

/** The part of the sample booking a promise points at. */
export type DocketMark = 'who' | 'meta' | 'lines' | 'total';

export interface DocketPromise {
  icon: LucideIcon;
  title: string;
  /** What the rubber stamp on the receipt reads. */
  stamp: string;
  mark: DocketMark;
  detail: string;
}

export const DOCKET_PROMISES: DocketPromise[] = [
  {
    icon: ShieldCheck,
    title: 'Every Provider Is Reviewed Before They Appear',
    stamp: 'Vetted',
    mark: 'who',
    detail: 'Applications are checked by our team. Nobody lists on Bachi by signing up alone.',
  },
  {
    icon: FileText,
    title: 'Insurance Verified per Category',
    stamp: 'Insured',
    mark: 'who',
    detail:
      'Categories that require coverage are checked against a live policy, with expiry tracked.',
  },
  {
    icon: Lock,
    title: 'Your Payment Is Held Until After Your Event',
    stamp: 'Held',
    mark: 'total',
    detail:
      'Bachi holds the funds through your event. Providers are paid only once the 48-hour window to report an issue has closed.',
  },
  {
    icon: ReceiptText,
    title: 'One Itemized Total, Before You Pay',
    stamp: 'Itemized',
    mark: 'lines',
    detail:
      'Package, add-ons, travel, the 7% service fee and tax — all shown on one screen before your card is authorized.',
  },
  {
    icon: MessageSquare,
    title: 'Messages Stay on the Platform',
    stamp: 'On record',
    mark: 'meta',
    detail:
      'Your thread with the provider lives on your booking, so support can see exactly what was agreed.',
  },
  {
    icon: LifeBuoy,
    title: 'Something Went Wrong? Report It',
    stamp: 'Disputable',
    mark: 'total',
    detail: 'Raise an issue on the booking and our team steps in before the payout is released.',
  },
];

/** The sample booking on the receipt. Amounts are whole cents. */
export const SAMPLE_BOOKING = {
  reference: 'BK-4192',
  when: '8 Sep 2026 · 19:30',
  what: 'Private chef · 14 guests',
  who: 'Marisol Vega · New York, NY',
  lines: [
    { label: 'Tasting menu, 5 courses', cents: 52000 },
    { label: 'Travel', cents: 2800 },
    { label: 'Bachi service fee (7%)', cents: 3640 },
    { label: 'Tax', cents: 3700 },
  ],
} as const;
