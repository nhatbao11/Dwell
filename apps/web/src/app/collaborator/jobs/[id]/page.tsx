import { Suspense } from 'react';
import { AssignmentDetail } from '@/features/collaborator/components/AssignmentDetail';
import Loading from '../../loading';
export const metadata = { title: 'Dwell' };
async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AssignmentDetail id={id} />;
}
export default function Page(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Loading />}>
      <Content {...props} />
    </Suspense>
  );
}
