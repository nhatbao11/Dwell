import type { ReactNode } from 'react';
import { SiteLayout } from '@/components/layout/SiteLayout';

/** The shared public header stays mounted while navigating within the site. */
export default function PublicSiteLayout({ children }: { children: ReactNode }) {
  return <SiteLayout footerVariant="none">{children}</SiteLayout>;
}
