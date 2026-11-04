import { AdminUsersView } from '@/features/admin/AdminUsersView';
export const metadata = {
  title: 'Dwell',
  description: 'Quản lý tài khoản, vai trò, trạng thái và phiên đăng nhập trên Dwell.',
};
export default function AdminUsersPage() {
  return <AdminUsersView />;
}
