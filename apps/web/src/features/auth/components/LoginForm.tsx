'use client';

import { LogIn } from 'lucide-react';
import { DialogAction } from '@/components/ui/DialogAction';
import { AuthField } from './AuthField';
import { PasswordField } from './PasswordField';
import { PhoneLoginOption } from './PhoneLoginOption';
import { ForgotPasswordForm } from './ForgotPasswordForm';
import { AuthPreviewFeedback } from './AuthPreviewFeedback';
import { useAuthPreviewForm } from '../hooks/useAuthPreviewForm';

export function LoginForm() {
  const { values, errors, previewComplete, update, handleBlur, handleSubmit } =
    useAuthPreviewForm('login');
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
      >
        <AuthField
          id="login-identifier"
          name="identifier"
          label="Số điện thoại hoặc email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          maxLength={254}
          placeholder="Nhập số điện thoại hoặc email"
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
        {previewComplete && <AuthPreviewFeedback mode="login" />}
      </form>
      <div className="flex justify-end">
        <DialogAction
          label="Quên mật khẩu?"
          title="Khôi phục mật khẩu"
          className="text-link text-sm font-medium text-navy underline underline-offset-4"
        >
          <ForgotPasswordForm />
        </DialogAction>
      </div>
      <button type="submit" form="login-form" className="auth-submit mt-5">
        <LogIn size={18} />
        Đăng nhập
      </button>
      <PhoneLoginOption />
    </>
  );
}
