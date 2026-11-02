import { Info } from 'lucide-react';
import type { AuthMode } from '../types';

export function AuthPreviewFeedback({ mode }: { mode: AuthMode }) {
  return (
    <div
      role="status"
      className="flex gap-3 rounded-xl border border-navy/15 bg-[#eef3fa] p-4 text-sm leading-6 text-navy"
    >
      <Info size={19} className="mt-0.5 shrink-0" />
      <p>
        Thông tin đã hợp lệ.{' '}
        {mode === 'register'
          ? 'Chưa có tài khoản nào được tạo hoặc mã xác thực nào được gửi.'
          : 'Chưa xác thực tài khoản hoặc tạo phiên đăng nhập.'}{' '}
        Tính năng này đang ở bước dựng giao diện.
      </p>
    </div>
  );
}
