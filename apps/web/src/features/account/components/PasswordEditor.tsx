'use client';

import { useState, type FormEvent } from 'react';
import { KeyRound } from 'lucide-react';
import { DialogAction } from '@/components/ui/DialogAction';
import { PasswordField } from '@/features/auth/components/PasswordField';

export function PasswordEditor() {
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [complete, setComplete] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setComplete(false);
    if (!current.trim()) {
      setError('Nhập mật khẩu hiện tại.');
      return;
    }
    if (password.length < 8 || !password.trim()) {
      setError('Mật khẩu mới cần ít nhất 8 ký tự.');
      return;
    }
    if (password === current) {
      setError('Mật khẩu mới cần khác mật khẩu hiện tại.');
      return;
    }
    if (confirm !== password) {
      setError('Mật khẩu xác nhận chưa khớp.');
      return;
    }
    setError('');
    setComplete(true);
  }
  return (
    <DialogAction
      title="Đổi mật khẩu"
      label={
        <>
          <KeyRound size={15} />
          Đổi mật khẩu
        </>
      }
      className="button-outline text-sm"
    >
      <form
        method="post"
        action="#"
        noValidate
        onSubmit={submit}
        onChange={() => {
          setError('');
          setComplete(false);
        }}
        className="space-y-5"
        aria-label="Đổi mật khẩu"
      >
        <PasswordField
          id="account-current-password"
          name="currentPassword"
          label="Mật khẩu hiện tại"
          value={current}
          onChange={(event) => setCurrent(event.target.value)}
          autoComplete="current-password"
          required
          maxLength={128}
        />
        <PasswordField
          id="account-new-password"
          name="newPassword"
          label="Mật khẩu mới"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          required
          maxLength={128}
          strength
        />
        <PasswordField
          id="account-confirm-password"
          name="confirmPassword"
          label="Nhắc lại mật khẩu mới"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          autoComplete="new-password"
          required
          maxLength={128}
        />
        {error && (
          <p role="alert" className="text-sm text-[#b42318]">
            {error}
          </p>
        )}
        {complete && (
          <p role="status" className="rounded-lg bg-surface p-3 text-sm text-navy">
            Thông tin hợp lệ. Chưa kiểm tra mật khẩu hiện tại hoặc đổi mật khẩu thực tế vì đây là
            bản dựng giao diện.
          </p>
        )}
        <button type="submit" className="auth-submit">
          Cập nhật mật khẩu
        </button>
      </form>
    </DialogAction>
  );
}
