import { Suspense } from 'react';
import AdminLoading from '../../loading';
import { AdminServiceFormView } from '@/features/admin/AdminServiceFormView';
export const metadata = { title: 'Chi tiết gói dịch vụ' };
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
