import { Suspense } from 'react';
import { AssignmentDetail } from '@/features/collaborator/components/AssignmentDetail';
import { PreviewGate } from '@/features/collaborator/components/CollaborationUI';
import Loading from '../../loading';
export const metadata = { title: 'Chi tiết công việc' };
async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <PreviewGate>
      <AssignmentDetail id={id} />
    </PreviewGate>
  );
}
export default function Page(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Loading />}>
      <Content {...props} />
    </Suspense>
  );
}
