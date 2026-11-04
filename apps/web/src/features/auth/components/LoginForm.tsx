'use client';
import Link from 'next/link';
import { LogIn } from '@/components/ui/icons';
import { AuthField } from './AuthField';
import { PasswordField } from './PasswordField';
import { useAuthForm } from '../hooks/useAuthForm';
export function LoginForm() {
  const { values, errors, pending, update, handleBlur, handleSubmit } = useAuthForm('login');
  return (
    <>
      <form
        id="login-form"
        method="post"
        action="#"
        noValidate
        onSubmit={handleSubmit}
        onBlur={handleBlur}
        className="mt-7 space-y-5"
        aria-label="Đăng nhập tài khoản"
        aria-busy={pending}
      >
        <AuthField
          id="login-identifier"
          name="identifier"
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          maxLength={254}
          placeholder="Nhập email đã đăng ký"
          value={values.identifier}
          onChange={(e) => update('identifier', e.target.value)}
          error={errors.identifier}
        />
        <PasswordField
          id="login-password"
          name="password"
          label="Mật khẩu"
          autoComplete="current-password"
          required
          maxLength={128}
          placeholder="Nhập mật khẩu của bạn"
          value={values.password}
          onChange={(e) => update('password', e.target.value)}
          error={errors.password}
        />
        <div className="flex justify-end">
          <Link
            href={`/forgot-password${values.identifier ? '?email=' + encodeURIComponent(values.identifier) : ''}`}
            className="inline-flex min-h-10 items-center text-sm font-semibold text-navy underline underline-offset-4"
          >
            Quên mật khẩu?
          </Link>
        </div>
        <button
          type="submit"
          disabled={pending}
          className="auth-submit disabled:cursor-wait disabled:opacity-60"
        >
          <LogIn size={18} />
          {pending ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </button>
      </form>
      <p className="mt-4 text-caption text-muted">
        Đăng nhập bằng email và mật khẩu. Nếu quên mật khẩu, bạn có thể yêu cầu liên kết khôi phục
        qua email.
      </p>
    </>
  );
}
