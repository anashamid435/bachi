/** Base URL of the Bachi API. Set NEXT_PUBLIC_API_BASE_URL in .env.local. */
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5614';

/** The API's health check: GET / answers 200 while the server is up. */
export const API_HEALTH_URL = `${API_BASE_URL}/`;

/** A tiny file on the website itself, used to tell "offline" from "API down". */
export const CONNECTIVITY_PROBE_URL = '/icon.svg';
