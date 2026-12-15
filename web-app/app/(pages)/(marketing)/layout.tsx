import { SiteFooter } from '@/app/_shared/components/layout/siteFooter/siteFooter';
import { SiteHeader } from '@/app/_shared/components/layout/siteHeader/siteHeader';

/** Public pages: the site header, the page, the site footer. */
export default function MarketingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
    </>
  );
}
