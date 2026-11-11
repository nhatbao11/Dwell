// Client session UI resolves after hydration.
export const instant = false;
import type { ReactNode } from 'react';
import { CollaborationProvider } from '@/features/collaborator/components/CollaborationProvider';
import { getCollaborationPreview } from '@/features/collaborator/data/collaboration.server';
import '@/features/collaborator/collaborator.css';
export default async function Layout({ children }: { children: ReactNode }) {
  return (
    <CollaborationProvider initialData={await getCollaborationPreview()}>
      {children}
    </CollaborationProvider>
  );
}
