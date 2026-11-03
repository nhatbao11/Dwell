import { AdminUsersView } from '@/features/admin/AdminUsersView';
export const metadata = {
  title: 'Quản lý người dùng',
  description: 'Bản mẫu quản lý tài khoản và hoạt động người dùng trên Dwell.',
};
export default function AdminUsersPage() {
  return <AdminUsersView />;
}
