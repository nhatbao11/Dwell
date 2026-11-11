'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { KeyRound } from '@/components/ui/icons';
import { DialogAction } from '@/components/ui/DialogAction';
import { Alert } from '@/components/ui/Alert';
import { useToast } from '@/components/providers/ToastProvider';
import { changePassword } from '@/lib/auth-session';
import { PasswordField } from '@/features/auth/components/PasswordField';

export function PasswordEditor({ onUpdated }: { onUpdated?: () => void }) {
  const { notify } = useToast();
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [complete, setComplete] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const dialog = event.currentTarget.closest('dialog');
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setComplete(false);
    if (!current) {
      setError('Nhập mật khẩu hiện tại.');
      return;
    }
    if (password.length < 15) {
      setError('Mật khẩu mới cần ít nhất 15 ký tự.');
      return;
    }
    if (password.length > 128) {
      setError('Mật khẩu mới không quá 128 ký tự.');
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
    setPending(true);
    try {
      await changePassword({
        currentPassword: current,
        newPassword: password,
      });
      setCurrent('');
      setPassword('');
      setConfirm('');
      setComplete(true);
      onUpdated?.();
      notify({
        id: 'password-updated',
        tone: 'success',
        message: 'Đã đổi mật khẩu thành công.',
      });
      closeTimerRef.current = setTimeout(() => {
        setComplete(false);
        dialog?.close();
      }, 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể đổi mật khẩu.');
    } finally {
      setPending(false);
    }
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
          if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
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
        {error && <Alert tone="error">{error}</Alert>}
        {complete && (
          <Alert tone="success">
            Mật khẩu mới đã được cập nhật. Các phiên đăng nhập trên thiết bị khác đã được thu hồi.
          </Alert>
        )}
        <button type="submit" disabled={pending || complete} className="auth-submit">
          {pending ? 'Đang cập nhật mật khẩu…' : 'Đổi mật khẩu'}
        </button>
      </form>
    </DialogAction>
  );
}
