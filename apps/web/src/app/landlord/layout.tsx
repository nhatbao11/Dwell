// Browser-only demo session intentionally defers these segments until hydration.
export const instant = false;
import { RequireDemoSession } from '@/components/session/RequireDemoSession';
import { UserRole } from '@dwell/types';
import type { ReactNode } from 'react';
import { getLandlordData } from '@/features/landlord/data/landlord.server';
import { LandlordProvider } from '@/features/landlord/components/LandlordProvider';
export default async function Layout({ children }: { children: ReactNode }) {
  return (
    <RequireDemoSession role={UserRole.LANDLORD}>
      <LandlordProvider initial={await getLandlordData()}>{children}</LandlordProvider>
    </RequireDemoSession>
  );
}
