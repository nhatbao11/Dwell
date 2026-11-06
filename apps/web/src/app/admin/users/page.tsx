import { AdminUsersView } from '@/features/admin/AdminUsersView';
// RequireSession withholds this page until the client session is ready.
export const instant = false;
export const metadata = {
  title: 'Dwell',
  description: 'Quản lý tài khoản, vai trò, trạng thái và phiên đăng nhập trên Dwell.',
};
export default function AdminUsersPage() {
  return <AdminUsersView />;
}
