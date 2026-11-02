import { Alert } from '@/components/ui/Alert';
import type { AuthMode } from '../types';

export function AuthPreviewFeedback({ mode }: { mode: AuthMode }) {
  return (
    <Alert>
      <p>
        Thông tin đã hợp lệ.{' '}
        {mode === 'register'
          ? 'Chưa có tài khoản nào được tạo hoặc mã xác thực nào được gửi.'
          : 'Chưa xác thực tài khoản hoặc tạo phiên đăng nhập.'}{' '}
        Tính năng này đang ở bước dựng giao diện.
      </p>
    </Alert>
  );
}
