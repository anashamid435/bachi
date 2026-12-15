import { PROVIDERS_BROWSE_HREF, ROUTES } from '@/app/_shared/lib/config/routes';

export interface NavLink {
  label: string;
  href: string;
}

export interface FooterColumn {
  heading: string;
  links: NavLink[];
}

export const SITE = {
  name: 'Bachi',
  title: 'Bachi — Book private chefs, DJs, bartenders and photographers',
  description:
    'Book vetted chefs, DJs, bartenders, photographers and waitstaff for your event — with the full price shown before you pay.',
  supportEmail: 'info@bookbachi.com',
  supportHours: 'Monday to Sunday, 9:00am–9:00pm ET',
  social: {
    instagram: 'https://www.instagram.com/bookbachi',
    facebook: 'https://www.facebook.com/bookbachi',
  },
} as const;

/** Header navigation. The mobile menu adds Help at the end. */
export const MAIN_NAV: NavLink[] = [
  { label: 'Services', href: ROUTES.categories },
  { label: 'Providers', href: PROVIDERS_BROWSE_HREF },
  { label: 'How It Works', href: ROUTES.howItWorks },
  { label: 'Trust & Safety', href: ROUTES.trustSafety },
  { label: 'Become a Provider', href: ROUTES.provider },
];

export const MOBILE_NAV: NavLink[] = [
  ...MAIN_NAV,
  { label: 'Help', href: ROUTES.help },
];

export const FOOTER_COLUMNS: FooterColumn[] = [
  {
    heading: 'Book',
    links: [
      { label: 'All services', href: ROUTES.categories },
      { label: 'Private chefs', href: ROUTES.category('chef') },
      { label: 'DJs', href: ROUTES.category('dj') },
      { label: 'Browse all providers', href: ROUTES.providers },
    ],
  },
  {
    heading: 'Providers',
    links: [
      { label: 'Become a provider', href: ROUTES.provider },
      { label: 'How payouts work', href: ROUTES.providerPayouts },
      { label: 'Insurance guide', href: ROUTES.providerInsuranceGuide },
      { label: 'Provider sign in', href: ROUTES.login },
    ],
  },
  {
    heading: 'Company',
    links: [
      { label: 'How it works', href: ROUTES.howItWorks },
      { label: 'Trust & safety', href: ROUTES.trustSafety },
      { label: 'Help centre', href: ROUTES.help },
    ],
  },
  {
    heading: 'Legal',
    links: [
      { label: 'Terms of service', href: ROUTES.terms },
      { label: 'Privacy policy', href: ROUTES.privacy },
    ],
  },
];

export const FOOTER_BOTTOM_LINKS: NavLink[] = [
  { label: 'Terms', href: ROUTES.terms },
  { label: 'Privacy', href: ROUTES.privacy },
];

/** The places Bachi serves, in the order the site lists them. */
export const SERVICE_AREAS = [
  'New York City',
  'The Hamptons',
  "Martha's Vineyard",
  'Nantucket',
] as const;
