import { Suspense } from 'react';
import AdminLoading from '../../loading';
import { ManagedUserDetailView } from '@/features/admin/ManagedUserDetailView';
// RequireSession withholds this page until the client session is ready.
export const instant = false;
export const metadata = {
  title: 'Dwell',
  description: 'Thông tin tài khoản người dùng trên Dwell.',
};
async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ManagedUserDetailView key={id} userId={id} />;
}
export default function Page(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Content {...props} />
    </Suspense>
  );
}
