import {
  Calendar,
  FileText,
  Lock,
  ReceiptText,
  Search,
  Sparkle,
  Star,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { StatStripItem } from '@/app/_shared/components/marketing/pageParts/statStrip/statStrip';
import { SERVICE_AREAS } from '@/app/_shared/lib/config/site';

export interface ProviderBenefit {
  icon: LucideIcon;
  title: string;
  body: string;
}

export interface ProviderStep {
  title: string;
  body: string;
}

export interface ProviderMarket {
  name: (typeof SERVICE_AREAS)[number];
  status: 'live' | 'soon';
  /** Takes two columns on wider screens. */
  featured?: boolean;
  body: string;
}

/** The band under the banner. */
export const PROVIDER_STATS: StatStripItem[] = [
  { icon: ReceiptText, value: '2–3 days', label: 'Payout after the event' },
  { icon: Calendar, value: 'You set', label: 'Rates, packages, service area' },
  { icon: Lock, value: 'No fee', label: 'To list or to be listed' },
];

/** "What a Bachi Listing Gets You". */
export const PROVIDER_BENEFITS: ProviderBenefit[] = [
  {
    icon: Search,
    title: 'Access Qualified Leads',
    body: 'Connect with customers actively looking for your service in your area — not browsers, people with a date and a guest count.',
  },
  {
    icon: Sparkle,
    title: 'Expand Your Visibility',
    body: 'Your profile sits in front of customers across premium markets who would never have found you otherwise.',
  },
  {
    icon: Calendar,
    title: 'Flexible Opportunities',
    body: 'Accept the work that fits your schedule and decline the rest. You set your own service area, rates and packages.',
  },
  {
    icon: Star,
    title: 'Grow Your Business',
    body: 'Build a review history that travels with your profile, and turn one event into the next booking.',
  },
  {
    icon: FileText,
    title: 'A Professional Marketplace Presence',
    body: 'A profile that shows your packages, your credentials and your work properly — no listing fee, ever.',
  },
];

/** "From Application to Payout". */
export const PROVIDER_STEPS: ProviderStep[] = [
  {
    title: 'Apply',
    body: 'Tell us your category, your service area and what you charge, and show us your work. It takes about fifteen minutes.',
  },
  {
    title: 'We Verify',
    body: 'Our team checks your identity and, in categories that require it, your insurance against a current policy. We may ask for references.',
  },
  {
    title: 'Build Your Profile',
    body: 'Write your packages, set your rates and add your photographs. You control what you sell and what you charge for it.',
  },
  {
    title: 'Take Bookings',
    body: 'Requests arrive with the event details attached. Answer within 24 hours, do the job, and the payout follows two to three days later.',
  },
];

/** "Where You Can Book Right Now", in SERVICE_AREAS order. */
export const PROVIDER_MARKETS: ProviderMarket[] = [
  {
    name: SERVICE_AREAS[0],
    status: 'live',
    featured: true,
    body: 'Private dining, rooftop celebrations, birthdays, corporate gatherings and special events.',
  },
  {
    name: SERVICE_AREAS[1],
    status: 'live',
    body: 'Summer entertaining, vacation homes, private dinners and weekend celebrations.',
  },
  {
    name: SERVICE_AREAS[2],
    status: 'soon',
    body: 'Family gatherings, hospitality experiences, celebrations and private events.',
  },
  {
    name: SERVICE_AREAS[3],
    status: 'soon',
    body: 'Vacation rentals, private dining, bartenders, DJs and premium hospitality experiences.',
  },
];
