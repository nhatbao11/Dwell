import { RequireSession } from '@/components/session/RequireSession';
import { UserRole } from '@dwell/types';
import { Suspense, type ReactNode } from 'react';
import { CollaborationProvider } from '@/features/collaborator/components/CollaborationProvider';
import { getCollaborationPreview } from '@/features/collaborator/data/collaboration.server';
import { CollaboratorShell } from '@/features/collaborator/components/CollaboratorShell';
import '@/features/collaborator/collaborator.css';
import Loading from './loading';
export const metadata = {
  title: 'Dwell',
  robots: { index: false, follow: false },
};
export default async function Layout({ children }: { children: ReactNode }) {
  return (
    <RequireSession role={UserRole.COLLABORATOR}>
      <CollaborationProvider initialData={await getCollaborationPreview()}>
        <Suspense fallback={<Loading />}>
          <CollaboratorShell>{children}</CollaboratorShell>
        </Suspense>
      </CollaborationProvider>
    </RequireSession>
  );
}
