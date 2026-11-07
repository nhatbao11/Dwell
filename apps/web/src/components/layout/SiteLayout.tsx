import type { ReactNode } from 'react';
import { Footer } from './Footer';
import { Header } from './Header';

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
    <div>
      <Header activeNav={activeNav} wide={wideChrome} />
      {children}
      {footerVariant !== 'none' && <Footer variant={footerVariant} wide={wideChrome} />}
    </div>
  );
}
