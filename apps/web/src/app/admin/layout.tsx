// Client session UI resolves after hydration.
export const instant = false;
import { RequireSession } from '@/components/session/RequireSession';
import { UserRole } from '@dwell/types';
import type { Metadata } from 'next';
import { Suspense, type ReactNode } from 'react';
import AdminLoading from './loading';
import { OperationsProvider } from '@/features/admin/components/OperationsProvider';
import { AdminProvider } from '@/features/admin/components/AdminProvider';
import { AdminShell } from '@/features/admin/components/AdminShell';
import { getAdminPreviewData } from '@/features/admin/data/admin.server';
import '@/features/admin/admin.css';
export const metadata: Metadata = {
  title: 'Dwell',
  robots: { index: false, follow: false },
};
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const initialData = await getAdminPreviewData();
  return (
    <RequireSession role={UserRole.ADMIN}>
      <AdminProvider initialData={initialData}>
        <OperationsProvider initialData={initialData.operations} snapshot={initialData.snapshot}>
          <Suspense fallback={<AdminLoading />}>
            <AdminShell>{children}</AdminShell>
          </Suspense>
        </OperationsProvider>
      </AdminProvider>
    </RequireSession>
  );
}
