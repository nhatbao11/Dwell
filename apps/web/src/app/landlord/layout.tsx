// Client session UI resolves after hydration.
export const instant = false;
import { RequireSession } from '@/components/session/RequireSession';
import { UserRole } from '@dwell/types';
import type { ReactNode } from 'react';
import { getLandlordData } from '@/features/landlord/data/landlord.server';
import { LandlordProvider } from '@/features/landlord/components/LandlordProvider';
export default async function Layout({ children }: { children: ReactNode }) {
  return (
    <RequireSession role={UserRole.LANDLORD}>
      <LandlordProvider initial={await getLandlordData()}>{children}</LandlordProvider>
    </RequireSession>
  );
}
