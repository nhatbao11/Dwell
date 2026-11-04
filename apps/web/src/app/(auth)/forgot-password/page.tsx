import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ForgotPasswordView } from '@/features/auth/ForgotPasswordView';
export const metadata: Metadata = {
  title: 'Dwell',
  description: 'Yêu cầu liên kết đặt lại mật khẩu Dwell qua email.',
  robots: { index: false, follow: false },
};
export default function Page() {
  return (
    <Suspense fallback={<p className="text-muted">Đang mở biểu mẫu…</p>}>
      <ForgotPasswordView />
    </Suspense>
  );
}
