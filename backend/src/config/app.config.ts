import { registerAs } from '@nestjs/config';

export interface AppConfig {
  name: string;
  frontendUrl: string;
  adminUrl: string;
  apiUrl: string;
  /** Reverse proxies in front of the API; sets Express `trust proxy`. */
  trustProxyHops: number;
}

export default registerAs('app', (): AppConfig => ({
  name: process.env.APP_NAME || '',
  frontendUrl: process.env.FRONTEND_URL || '',
  adminUrl: process.env.ADMIN_URL || '',
  apiUrl: process.env.APP_URL || '',
  trustProxyHops: Number(process.env.TRUST_PROXY_HOPS ?? 1),
}));
