// Every route string in the app comes from here. Never hardcode a path.
export const ROUTES = {
  home: '/',
  categories: '/categories',
  category: (slug: string) => `/categories/${slug}`,
  providers: '/providers',
  search: '/search',
  howItWorks: '/how-it-works',
  trustSafety: '/trust-safety',
  help: '/help',
  provider: '/provider',
  providerPayouts: '/provider#payouts',
  providerInsuranceGuide: '/provider/insurance-guide',
  terms: '/terms',
  privacy: '/privacy',
  providerTerms: '/provider-terms',
  login: '/login',
  register: '/register',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  dashboard: '/dashboard',
  bookings: '/bookings',
} as const;

/** Search with the header's "Providers" link: browse everything. */
export const PROVIDERS_BROWSE_HREF = `${ROUTES.search}?browse=1`;

export const PUBLIC_ROUTES = [
  ROUTES.home,
  ROUTES.categories,
  ROUTES.providers,
  ROUTES.search,
  ROUTES.howItWorks,
  ROUTES.trustSafety,
  ROUTES.help,
  ROUTES.provider,
  ROUTES.terms,
  ROUTES.privacy,
  ROUTES.providerTerms,
  ROUTES.login,
  ROUTES.register,
  ROUTES.forgotPassword,
  ROUTES.resetPassword,
] as const;

export const PROTECTED_ROUTES = [ROUTES.dashboard, ROUTES.bookings] as const;

export const AUTH_ROUTES = [
  ROUTES.login,
  ROUTES.register,
  ROUTES.forgotPassword,
  ROUTES.resetPassword,
] as const;

export const DEFAULT_LOGIN_REDIRECT = ROUTES.dashboard;
export const DEFAULT_LOGOUT_REDIRECT = ROUTES.login;

const PUBLIC_SET = new Set<string>(PUBLIC_ROUTES);
const PROTECTED_SET = new Set<string>(PROTECTED_ROUTES);
const AUTH_SET = new Set<string>(AUTH_ROUTES);

const matchesRoute = (
  pathname: string,
  exactSet: Set<string>,
  prefixes: readonly string[],
): boolean => {
  if (exactSet.has(pathname)) return true;
  return prefixes.some(
    (route) => route !== '/' && pathname.startsWith(`${route}/`),
  );
};

export const isPublicRoute = (pathname: string): boolean =>
  matchesRoute(pathname, PUBLIC_SET, PUBLIC_ROUTES);

export const isProtectedRoute = (pathname: string): boolean =>
  matchesRoute(pathname, PROTECTED_SET, PROTECTED_ROUTES);

export const isAuthRoute = (pathname: string): boolean =>
  matchesRoute(pathname, AUTH_SET, AUTH_ROUTES);
