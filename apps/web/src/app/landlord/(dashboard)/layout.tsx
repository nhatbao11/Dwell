// Client session UI resolves after hydration.
export const instant = false;
import type { ReactNode } from 'react';
import { LandlordShell } from '@/features/landlord/components/LandlordShell';
export default function Layout({ children }: { children: ReactNode }) {
  return <LandlordShell>{children}</LandlordShell>;
}
