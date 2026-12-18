/** Where a request came from, for audit rows and terms acceptances. */
export interface RequestContext {
  /** From `X-Forwarded-For` through `TRUST_PROXY_HOPS`. */
  ipAddress: string | null;
  userAgent: string | null;
}
