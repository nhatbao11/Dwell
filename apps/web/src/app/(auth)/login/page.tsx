import { Suspense } from 'react';
import type { Metadata } from 'next';
import { AuthPageView } from '@/features/auth/AuthPageView';

export const metadata: Metadata = {
  title: 'Đăng nhập',
  description:
    'Đăng nhập Dwell để xem lại những không gian bạn quan tâm và tiếp tục tìm nơi ở phù hợp.',
};
export default function Page() {
  return (
    <Suspense fallback={<p className="text-muted">Đang mở biểu mẫu…</p>}>
      <AuthPageView mode="login" />
    </Suspense>
  );
}
