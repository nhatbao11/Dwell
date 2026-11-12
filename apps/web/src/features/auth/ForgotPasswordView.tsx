'use client';
import { getErrorMessage } from '@/lib/errors';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Mail, Send } from '@/components/ui/icons';
import { useToast } from '@/components/providers/ToastProvider';
import { AuthRequestError, forgotPassword } from '@/lib/auth-session';
import { AuthField } from './components/AuthField';
import { isValidEmail } from './utils/validation';
export function ForgotPasswordView() {
  const params = useSearchParams();
  const [email, setEmail] = useState(params.get('email') || '');
  const [fieldError, setFieldError] = useState('');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const busy = useRef(false);
  const { notify } = useToast();
  useEffect(() => {
    if (!cooldown) return;
    const timer = window.setTimeout(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || cooldown) return;
    if (!isValidEmail(email) || email.trim().length > 254) {
      setFieldError('Nhập địa chỉ email hợp lệ.');
      event.currentTarget.querySelector<HTMLInputElement>('input')?.focus();
      notify({ id: 'auth-forgot-password', tone: 'error', message: 'Nhập email hợp lệ.' });
      return;
    }
    busy.current = true;
    setPending(true);
    setFieldError('');
    try {
      const result = await forgotPassword({ email: email.trim().toLowerCase() });
      setMessage(result.message);
      setCooldown(60);
      notify({
        id: 'auth-forgot-password',
        tone: 'success',
        message: 'Đã tiếp nhận yêu cầu đặt lại.',
      });
    } catch (cause) {
      const text =
        cause instanceof AuthRequestError && (cause.status >= 500 || cause.status === 0)
          ? 'Chưa gửi được yêu cầu. Vui lòng thử lại.'
          : cause instanceof Error
            ? cause.message
            : 'Chưa gửi được yêu cầu. Vui lòng thử lại.';
      setFieldError(text);
      notify({
        id: 'auth-forgot-password',
        tone: 'error',
        message: getErrorMessage(cause, 'Chưa gửi được yêu cầu.'),
      });
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return (
    <>
      <span className="mb-5 flex size-12 items-center justify-center rounded-xl bg-info-soft text-info">
        <Mail size={24} />
      </span>
      <h1 className="text-[28px] font-semibold tracking-tight text-navy sm:text-[32px]">
        Quên mật khẩu?
      </h1>
      <p className="mt-3 text-[15px] leading-7 text-muted">
        Nhập email đã đăng ký. Dwell sẽ gửi liên kết để bạn đặt mật khẩu mới.
      </p>
      {message && (
        <p className="mt-5 text-sm leading-6 text-muted">
          Liên kết có hiệu lực 15 phút. Hãy kiểm tra hộp thư và mục thư rác trước khi gửi lại.
        </p>
      )}
      <form
        className="mt-7 space-y-5"
        noValidate
        onSubmit={submit}
        aria-label="Yêu cầu đặt lại mật khẩu"
        aria-busy={pending}
      >
        <AuthField
          id="forgot-email"
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={254}
          required
          value={email}
          disabled={pending || cooldown > 0}
          placeholder="Nhập email đã đăng ký"
          error={fieldError}
          onChange={(e) => {
            setEmail(e.target.value);
            setFieldError('');
          }}
        />
        <button
          type="submit"
          className="auth-submit disabled:cursor-not-allowed disabled:opacity-60"
          disabled={pending || cooldown > 0}
        >
          <Send size={18} />
          {pending
            ? 'Đang gửi yêu cầu…'
            : cooldown
              ? `Gửi lại sau ${cooldown}s`
              : message
                ? 'Gửi lại liên kết'
                : 'Gửi liên kết đặt lại mật khẩu'}
        </button>
        {message && (
          <button
            type="button"
            className="text-sm font-medium text-navy underline underline-offset-4"
            onClick={() => {
              setMessage('');
              setCooldown(0);
            }}
          >
            Dùng email khác
          </button>
        )}
      </form>
      <Link
        href="/login"
        className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-navy"
      >
        <ArrowLeft size={16} />
        Quay lại đăng nhập
      </Link>
    </>
  );
}
