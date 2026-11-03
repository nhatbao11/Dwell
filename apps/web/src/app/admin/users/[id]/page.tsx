import { Suspense } from 'react';
import AdminLoading from '../../loading';
import { notFound } from 'next/navigation';
import { AdminUserDetailView } from '@/features/admin/AdminUserDetailView';
import { getAdminUserIds } from '@/features/admin/data/admin.server';
export const metadata = {
  title: 'Hồ sơ người dùng',
  description: 'Thông tin và hoạt động người dùng trong bản mẫu quản trị Dwell.',
};
export const generateStaticParams = getAdminUserIds;
async function AdminUserContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(await getAdminUserIds()).some((user) => user.id === id)) notFound();
  return <AdminUserDetailView userId={id} />;
}

export default function AdminUserPage(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminUserContent {...props} />
    </Suspense>
  );
}
