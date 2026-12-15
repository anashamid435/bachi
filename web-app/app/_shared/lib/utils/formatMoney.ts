const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

/** Whole cents to a US dollar string with grouping: 162140 → "$1,621.40". */
export const formatUsd = (cents: number): string => usd.format(cents / 100);
