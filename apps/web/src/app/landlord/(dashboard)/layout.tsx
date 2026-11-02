// Browser-only demo session intentionally defers these segments until hydration.
export const instant = false;
import type { ReactNode } from 'react';
import { LandlordShell } from '@/features/landlord/components/LandlordShell';
export default function Layout({ children }: { children: ReactNode }) {
  return <LandlordShell>{children}</LandlordShell>;
}
