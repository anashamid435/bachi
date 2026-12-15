import { MapPin, ReceiptText, ShieldCheck, Sparkle, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type CompareView = 'directory' | 'bachi';

export interface CompareRow {
  icon: LucideIcon;
  title: string;
  /** How it works on Bachi. */
  bachi: string;
  /** How it tends to work on a directory. */
  directory: string;
}

export const COMPARE_VIEWS: { id: CompareView; label: string }[] = [
  { id: 'directory', label: 'On a directory' },
  { id: 'bachi', label: 'On Bachi' },
];

export const COMPARE_ROWS: CompareRow[] = [
  {
    icon: ShieldCheck,
    title: 'Curated Hospitality Professionals',
    bachi:
      'Experienced chefs, bartenders, DJs and hospitality experts, selected for quality, service and reliability — and reviewed by our team before a profile goes live.',
    directory: 'Anyone with a card and an email address, listed by dinnertime.',
  },
  {
    icon: Sparkle,
    title: 'Hand-Selected Experiences',
    bachi:
      'Every service is chosen to create memorable moments for private events, homes and celebrations, rather than to fill a directory.',
    directory: 'Whatever anyone thought to add, ordered by who paid for placement.',
  },
  {
    icon: Users,
    title: 'Personalised Matching',
    bachi:
      'We match you with the right professional for your needs, preferences, event type and location — not the first name in a list.',
    directory: 'A search box, and whoever happens to rank first inside it.',
  },
  {
    icon: ReceiptText,
    title: 'Multiple Services, One Platform',
    bachi:
      'Private chefs, hibachi, bartenders, DJs, photographers and waitstaff, booked from one place and itemised on one total.',
    directory: 'Five bookings, five contracts, five deposits, five phone numbers.',
  },
  {
    icon: MapPin,
    title: 'Premium Markets',
    bachi: 'Serving New York City and the Hamptons, with Martha’s Vineyard and Nantucket next.',
    directory: 'Nationwide coverage, which means nobody within forty miles of you.',
  },
];
