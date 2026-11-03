import type { ReactNode } from 'react';
import { Footer } from '@/components/layout/Footer';

export default function HomeLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <Footer />
    </>
  );
}
