import type { Metadata, Viewport } from 'next';
import './globals.css';
import { fontVariables } from '@/app/_shared/assets/fonts';
import { NetworkGuard } from '@/app/_shared/components/errors/networkGuard/networkGuard';
import { CookieConsentProvider } from '@/app/_shared/components/marketing/cookieNotice/cookieConsent';
import { CookieNotice } from '@/app/_shared/components/marketing/cookieNotice/cookieNotice';
import { QueryProvider } from '@/app/_shared/components/providers/QueryProvider';
import { StoreProvider } from '@/app/_shared/components/providers/StoreProvider';
import { ThemeProvider } from '@/app/_shared/components/providers/ThemeProvider';
import { SITE } from '@/app/_shared/lib/config/site';

export const metadata: Metadata = {
  title: {
    template: '%s | Bachi',
    default: SITE.title,
  },
  description: SITE.description,
  applicationName: SITE.name,
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: SITE.name,
    title: SITE.title,
    description: SITE.description,
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE.title,
    description: SITE.description,
  },
};

export const viewport: Viewport = {
  themeColor: '#11110f',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={fontVariables}
      suppressHydrationWarning
    >
      <body className="antialiased min-h-screen">
        <StoreProvider>
          <ThemeProvider>
            <QueryProvider>
              <CookieConsentProvider>
                {children}
                <CookieNotice />
                <NetworkGuard />
              </CookieConsentProvider>
            </QueryProvider>
          </ThemeProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
