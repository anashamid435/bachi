import { SERVICE_AREAS } from '@/app/_shared/lib/config/site';

/** One choice in a hero search field. An empty id means "any". */
export interface SearchOption {
  id: string;
  label: string;
}

/** Query-string keys the search page reads. */
export const SEARCH_PARAMS = {
  service: 'category',
  city: 'location',
  date: 'date',
  guests: 'guests',
  browse: 'browse',
} as const;

export const SERVICE_OPTIONS: readonly SearchOption[] = [
  { id: '', label: 'Any service' },
  { id: 'chef', label: 'Private chefs' },
  { id: 'dj', label: 'DJs' },
];

export const CITY_OPTIONS: readonly SearchOption[] = [
  { id: '', label: 'Any city' },
  ...SERVICE_AREAS.map((area) => ({ id: area, label: area })),
];

export const GUEST_OPTIONS: readonly SearchOption[] = [
  { id: '', label: 'Any size' },
  { id: '1-10', label: '1–10 guests' },
  { id: '11-25', label: '11–25 guests' },
  { id: '26-50', label: '26–50 guests' },
  { id: '51-100', label: '51–100 guests' },
  { id: '101+', label: '101+ guests' },
];
