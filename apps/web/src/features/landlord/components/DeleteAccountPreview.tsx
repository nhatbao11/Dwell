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
      className="button-outline text-sm text-[#b42318]"
    >
      <p className="text-sm text-muted">
        Việc xóa ảnh hưởng cả vai trò thuê và cho thuê, tin đăng và lịch sử liên hệ. Đây là bản xem
        trước, chưa gửi yêu cầu thật.
      </p>
      <label className="mt-4 flex min-h-11 cursor-pointer items-start gap-3 text-sm">
        <input
          type="checkbox"
          className="mt-1 size-4 shrink-0 accent-navy"
          checked={agree}
          onChange={(e) => setAgree(e.target.checked)}
        />
        Tôi đã đọc phạm vi ảnh hưởng và muốn xem bước xác nhận.
      </label>
      <button
        type="button"
        disabled={!agree}
        className="button-solid mt-4 bg-[#b42318] disabled:opacity-40"
        onClick={() =>
          setMessage(
            'Đã xem bước xác nhận. Chưa có yêu cầu xóa nào được gửi; tài khoản và dữ liệu không bị xóa.',
          )
        }
      >
        Xác nhận trong bản xem trước
      </button>
      {message && <Alert className="mt-3">{message}</Alert>}
    </DialogAction>
  );
}
