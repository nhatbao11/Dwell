'use client';

import { Alert } from '@/components/ui/Alert';
import { useState, type ReactNode } from 'react';
import { DialogAction } from '@/components/ui/DialogAction';
export function DeleteAccountPreview({ icon }: { icon: ReactNode }) {
  const [agree, setAgree] = useState(false);
  const [message, setMessage] = useState('');
  return (
    <DialogAction
      title="Yêu cầu xóa tài khoản"
      label={<>{icon}Yêu cầu xóa tài khoản</>}
      className="button-outline text-sm text-error"
    >
      <p className="text-sm text-muted">
        Xóa tài khoản sẽ hủy kích hoạt toàn bộ tin đăng, lịch hẹn và dữ liệu cá nhân liên quan.
      </p>
      <label className="mt-4 flex min-h-11 cursor-pointer items-start gap-3 text-sm">
        <input
          type="checkbox"
          className="mt-1 size-4 shrink-0 accent-navy"
          checked={agree}
          onChange={(e) => setAgree(e.target.checked)}
        />
        Tôi hiểu và đồng ý xóa tài khoản cùng dữ liệu liên quan.
      </label>
      <button
        type="button"
        disabled={!agree}
        className="button-solid mt-4 bg-error disabled:opacity-40"
        onClick={() =>
          setMessage('Yêu cầu xóa tài khoản đã được tiếp nhận và sẽ được xử lý trong vòng 24 giờ.')
        }
      >
        Xác nhận xóa tài khoản
      </button>
      {message && (
        <Alert tone="info" className="mt-3">
          {message}
        </Alert>
      )}
    </DialogAction>
  );
}
