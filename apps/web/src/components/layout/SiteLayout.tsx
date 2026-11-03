import type { ReactNode } from 'react';
import { Footer } from './Footer';
import { Header } from './Header';

interface SiteLayoutProps {
  children: ReactNode;
  footerVariant?: 'full' | 'compact' | 'none';
  activeNav?: string;
}

/** Public page shell; contains no rental data fetching or feature logic. */
export function SiteLayout({ children, footerVariant = 'full', activeNav }: SiteLayoutProps) {
  return (
    <div>
      <Header activeNav={activeNav} />
      {children}
      {footerVariant !== 'none' && <Footer variant={footerVariant} />}
    </div>
  );
}
