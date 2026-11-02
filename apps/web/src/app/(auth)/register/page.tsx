import { Suspense } from 'react';
import type { Metadata } from 'next';
import { AuthPageView } from '@/features/auth/AuthPageView';

export const metadata: Metadata = {
  title: 'Tạo tài khoản',
  description: 'Tạo tài khoản Dwell dành cho người tìm nhà và chủ nhà cho thuê.',
};
export default function Page() {
  return (
    <Suspense fallback={<p className="text-muted">Đang mở biểu mẫu…</p>}>
      <AuthPageView mode="register" />
    </Suspense>
  );
}
