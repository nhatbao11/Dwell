import { AdminModerationView } from '@/features/admin/AdminModerationView';
// RequireSession withholds this page until the client session is ready.
export const instant = false;
export const metadata = {
  title: 'Dwell',
  description: 'Theo dõi hàng đợi và trải nghiệm kiểm duyệt tin đăng mẫu trên Dwell.',
};
export default function ModerationPage() {
  return <AdminModerationView />;
}
