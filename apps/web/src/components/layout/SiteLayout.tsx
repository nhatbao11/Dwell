import type { ReactNode } from 'react';
import { Footer } from './Footer';
import { Header } from './Header';
import { MobileBottomNav } from './MobileBottomNav';

interface SiteLayoutProps {
  children: ReactNode;
  footerVariant?: 'full' | 'compact' | 'none';
  activeNav?: string;
  wideChrome?: boolean;
}

/** Public page shell; contains no rental data fetching or feature logic. */
export function SiteLayout({
  children,
  footerVariant = 'full',
  activeNav,
  wideChrome = false,
}: SiteLayoutProps) {
  return (
    <div className="has-mobile-bottom-nav flex min-h-dvh flex-col">
      <Header activeNav={activeNav} wide={wideChrome} />
      <div className="flex flex-1 flex-col">{children}</div>
      {footerVariant !== 'none' && <Footer variant={footerVariant} wide={wideChrome} />}
      <MobileBottomNav />
    </div>
  );
}
