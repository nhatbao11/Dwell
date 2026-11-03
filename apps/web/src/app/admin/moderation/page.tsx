import { AdminModerationView } from '@/features/admin/AdminModerationView';
export const metadata = {
  title: 'Kiểm duyệt tin đăng',
  description: 'Theo dõi hàng đợi và trải nghiệm kiểm duyệt tin đăng mẫu trên Dwell.',
};
export default function ModerationPage() {
  return <AdminModerationView />;
}
