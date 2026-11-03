import type { ReactNode } from 'react';
import { Footer } from '@/components/layout/Footer';

export default function BrowseLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <Footer variant="compact" />
    </>
  );
}
