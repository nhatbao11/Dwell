'use client';

import { useState, type FormEvent } from 'react';
import { Pencil } from '@/components/ui/icons';
import { useDemoSession, updateDemoProfile } from '@/lib/demo-session';
import { DialogAction } from '@/components/ui/DialogAction';
import { Alert } from '@/components/ui/Alert';
import { FieldError } from '@/components/ui/FieldError';

export function ProfileEditor({ initialName }: { initialName: string }) {
  const { session } = useDemoSession();
  const [name, setName] = useState(session?.name || initialName);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim().length < 2) {
      setError('Nhập họ và tên, tối thiểu 2 ký tự.');
      event.currentTarget.querySelector('input')?.focus();
      return;
    }
    updateDemoProfile(name.trim());
    setError('');
    setMessage(
      'Đã lưu tên trong phiên giả lập. Thay đổi dùng chung cho cả hai vai trò, chưa gửi đến API.',
    );
  }
  return (
    <DialogAction
      title="Chỉnh sửa thông tin cá nhân"
      label={
        <>
          <Pencil size={15} />
          Chỉnh sửa
        </>
      }
      className="button-outline text-sm"
    >
      <form method="post" action="#" noValidate onSubmit={submit} className="space-y-5">
        <div>
          <label htmlFor="account-name" className="auth-label">
            Họ và tên
          </label>
          <input
            id="account-name"
            name="fullName"
            autoComplete="name"
            maxLength={100}
            required
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError('');
              setMessage('');
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'account-name-error' : undefined}
            className="auth-input mt-1.5"
          />
          <FieldError id="account-name-error" message={error} />
        </div>
        <p className="text-sm leading-6 text-muted">
          Đổi email hoặc số điện thoại cần xác minh lại qua hệ thống. Bản dựng hiện chưa hỗ trợ bước
          này.
        </p>
        {message && <Alert tone="success">{message}</Alert>}
        <button type="submit" className="auth-submit">
          Lưu thay đổi
        </button>
      </form>
    </DialogAction>
  );
}
