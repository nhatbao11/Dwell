import { Suspense } from 'react';
import { AdminAssignmentDetailView } from '@/features/collaborator/AdminAssignmentDetailView';
import Loading from '../../../loading';
export const metadata = { title: 'Chi tiết phân công cộng tác viên' };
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
