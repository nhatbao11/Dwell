import type { ReactNode } from 'react';
import { Footer } from './Footer';
import { Header, type HeaderUser } from './Header';

interface SiteLayoutProps {
  children: ReactNode;
  footerVariant?: 'full' | 'compact';
  className?: string;
  bottomBar?: ReactNode;
  user?: HeaderUser;
  activeNav?: string;
}

/** Public page shell; contains no rental data fetching or feature logic. */
export function SiteLayout({
  children,
  footerVariant = 'full',
  className,
  bottomBar,
  user,
  activeNav,
}: SiteLayoutProps) {
  return (
    <div className={className}>
      <Header user={user} activeNav={activeNav} />
      {children}
      <Footer variant={footerVariant} />
      {bottomBar}
    </div>
  );
}
