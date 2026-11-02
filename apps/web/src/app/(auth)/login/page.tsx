import type { Metadata } from 'next';
import { AuthPageView } from '@/features/auth/AuthPageView';

export const metadata: Metadata = {
  title: 'Đăng nhập',
  description:
    'Đăng nhập Dwell để xem lại những không gian bạn quan tâm và tiếp tục tìm nơi ở phù hợp.',
};
export default function Page() {
  return <AuthPageView mode="login" />;
}
