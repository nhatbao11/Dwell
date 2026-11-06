import { Suspense } from 'react';
import { AdminAssignmentDetailView } from '@/features/collaborator/AdminAssignmentDetailView';
import Loading from '../../../loading';
// RequireSession withholds this page until the client session is ready.
export const instant = false;
export const metadata = { title: 'Dwell' };
async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminAssignmentDetailView id={id} />;
}
export default function Page(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Loading />}>
      <Content {...props} />
    </Suspense>
  );
}
