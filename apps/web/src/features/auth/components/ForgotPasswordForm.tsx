'use client';

import { Alert } from '@/components/ui/Alert';
import { useState, type FormEvent } from 'react';
import { AuthField } from './AuthField';
import { isValidEmail, isValidPhone } from '../utils/validation';

export function ForgotPasswordForm() {
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState('');
  const [complete, setComplete] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValidEmail(identifier) && !isValidPhone(identifier)) {
      setError('Nhập số điện thoại hoặc email hợp lệ.');
      event.currentTarget.querySelector('input')?.focus();
      return;
    }
    setComplete(true);
  }
  return (
    <form
      method="post"
      action="#"
      noValidate
      onSubmit={submit}
      className="space-y-5"
      aria-label="Khôi phục mật khẩu"
    >
      <p className="text-body text-muted">
        Nhập số điện thoại hoặc email gắn với tài khoản của bạn.
      </p>
      <AuthField
        id="recovery-identifier"
        label="Số điện thoại hoặc email"
        name="identifier"
        autoComplete="username"
        required
        value={identifier}
        onChange={(e) => {
          setIdentifier(e.target.value);
          setError('');
          setComplete(false);
        }}
        error={error}
      />
      {complete && (
        <Alert>Đây là bản dựng giao diện. Chưa gửi mã hay liên kết khôi phục mật khẩu.</Alert>
      )}
      <button type="submit" className="auth-submit">
        Tiếp tục
      </button>
    </form>
  );
}
