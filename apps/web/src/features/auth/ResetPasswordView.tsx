'use client';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { KeyRound } from '@/components/ui/icons';
import { Alert } from '@/components/ui/Alert';
import { useToast } from '@/components/providers/ToastProvider';
import { AuthRequestError, resetPassword } from '@/lib/auth-session';
import { PasswordField } from './components/PasswordField';
export function ResetPasswordView() {
  const [token, setToken] = useState<string | null>(null);
  const captured = useRef(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [invalid, setInvalid] = useState(false);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const { notify } = useToast();
  useEffect(() => {
    if (captured.current) return;
    captured.current = true;
    const value = new URLSearchParams(window.location.hash.slice(1)).get('token') || '';
    window.history.replaceState(window.history.state, '', window.location.pathname);
    // Read the fragment only in the browser; never persist the reset credential.
    queueMicrotask(() => setToken(/^[A-Za-z0-9_-]{43}$/.test(value) ? value : ''));
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || !token) return;
    const next: typeof errors = {};
    if (password.length < 15 || password.length > 128)
      next.password = 'Mật khẩu cần từ 15 đến 128 ký tự.';
    if (confirm !== password || !confirm) next.confirm = 'Mật khẩu nhập lại chưa khớp.';
    setErrors(next);
    if (Object.keys(next).length) {
      notify({
        id: 'auth-reset-password',
        tone: 'error',
        message: 'Vui lòng kiểm tra mật khẩu và xác nhận mật khẩu.',
      });
      const form = event.currentTarget;
      requestAnimationFrame(() =>
        form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    busy.current = true;
    setPending(true);
    try {
      await resetPassword({ token, password });
      setDone(true);
      setToken('');
      notify({
        id: 'auth-reset-password',
        tone: 'success',
        message: 'Đã đổi mật khẩu. Hãy đăng nhập bằng mật khẩu mới.',
      });
    } catch (cause) {
      if (cause instanceof AuthRequestError && cause.code === 'INVALID_RESET_TOKEN')
        setInvalid(true);
      const text =
        cause instanceof Error ? cause.message : 'Không đổi được mật khẩu. Vui lòng thử lại.';
      notify({ id: 'auth-reset-password', tone: 'error', message: text });
    } finally {
      busy.current = false;
      setPending(false);
      setPassword('');
      setConfirm('');
    }
  }
  return (
    <>
      <span className="mb-5 flex size-12 items-center justify-center rounded-xl bg-info-soft text-info">
        <KeyRound size={24} />
      </span>
      <h1 className="text-[28px] font-semibold tracking-tight text-navy sm:text-[32px]">
        {done ? 'Đã đổi mật khẩu' : 'Đặt mật khẩu mới'}
      </h1>
      {token === null ? (
        <p role="status" className="mt-5 text-muted">
          Đang mở liên kết…
        </p>
      ) : done ? (
        <>
          <p className="mt-5 text-sm leading-6 text-muted">
            Hãy đăng nhập bằng mật khẩu mới để tiếp tục sử dụng Dwell.
          </p>
          <Link href="/login" className="auth-submit mt-6">
            Đăng nhập
          </Link>
        </>
      ) : !token || invalid ? (
        <>
          {!invalid && (
            <div className="mt-5">
              <Alert tone="error">
                Liên kết không hợp lệ hoặc đã hết hạn. Hãy yêu cầu một liên kết mới.
              </Alert>
            </div>
          )}
          <Link href="/forgot-password" className="auth-submit mt-6">
            Yêu cầu liên kết mới
          </Link>
          <Link
            href="/login"
            className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-navy"
          >
            Quay lại đăng nhập
          </Link>
        </>
      ) : (
        <>
          <p className="mt-3 text-[15px] leading-7 text-muted">
            Dùng ít nhất 15 ký tự. Sau khi đổi, bạn cần đăng nhập lại trên các thiết bị.
          </p>
          <form
            className="mt-7 space-y-5"
            noValidate
            onSubmit={submit}
            aria-label="Đặt mật khẩu mới"
            aria-busy={pending}
          >
            <PasswordField
              id="reset-password"
              label="Mật khẩu mới"
              name="password"
              autoComplete="new-password"
              required
              minLength={15}
              maxLength={128}
              strength
              value={password}
              disabled={pending}
              onChange={(e) => {
                setPassword(e.target.value);
                setErrors((current) => ({ ...current, password: undefined }));
              }}
              error={errors.password}
            />
            <PasswordField
              id="reset-confirm"
              label="Xác nhận mật khẩu mới"
              name="confirmPassword"
              autoComplete="new-password"
              required
              maxLength={128}
              value={confirm}
              disabled={pending}
              onChange={(e) => {
                setConfirm(e.target.value);
                setErrors((current) => ({ ...current, confirm: undefined }));
              }}
              error={errors.confirm}
            />
            <button
              type="submit"
              className="auth-submit disabled:cursor-wait disabled:opacity-60"
              disabled={pending}
            >
              {pending ? 'Đang lưu mật khẩu…' : 'Lưu mật khẩu mới'}
            </button>
          </form>
        </>
      )}
    </>
  );
}
