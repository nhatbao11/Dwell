import { Suspense } from 'react';
import AdminLoading from '../../loading';
import { AdminServiceFormView } from '@/features/admin/AdminServiceFormView';
// RequireSession withholds this page until the client session is ready.
export const instant = false;
export const metadata = { title: 'Dwell' };
async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminServiceFormView packageId={id} />;
}
export default function Page(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Content {...props} />
    </Suspense>
  );
}
