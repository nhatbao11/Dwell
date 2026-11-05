// Client session UI resolves after hydration.
export const instant = false;
import { RequireSession } from '@/components/session/RequireSession';
import { UserRole } from '@dwell/types';
import { Suspense, type ReactNode } from 'react';
import { getLandlordData } from '@/features/landlord/data/landlord.server';
import { LandlordProvider } from '@/features/landlord/components/LandlordProvider';
export default async function Layout({ children }: { children: ReactNode }) {
  return (
    <RequireSession role={UserRole.LANDLORD}>
      <Suspense
        fallback={<p className="page-container py-12 text-muted">Đang tải khu vực chủ nhà…</p>}
      >
        <LandlordProvider initial={await getLandlordData()}>{children}</LandlordProvider>
      </Suspense>
    </RequireSession>
  );
}
