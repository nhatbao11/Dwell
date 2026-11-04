import type { Metadata } from 'next';
import { ResetPasswordView } from '@/features/auth/ResetPasswordView';
export const metadata: Metadata = {
  title: 'Dwell',
  description: 'Đặt mật khẩu mới cho tài khoản Dwell.',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};
export default function Page() {
  return <ResetPasswordView />;
}
