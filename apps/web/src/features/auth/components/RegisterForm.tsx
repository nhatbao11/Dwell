'use client';

import { UserPlus } from 'lucide-react';
import { PreviewAction } from '@/components/ui/PreviewAction';
import { AuthField } from './AuthField';
import { PasswordField } from './PasswordField';
import { RoleSelector } from './RoleSelector';
import { AuthPreviewFeedback } from './AuthPreviewFeedback';
import { useAuthPreviewForm } from '../hooks/useAuthPreviewForm';

export function RegisterForm() {
  const { values, errors, previewComplete, update, handleBlur, handleSubmit } =
    useAuthPreviewForm('register');
  return (
    <form
      method="post"
      action="#"
      noValidate
      onSubmit={handleSubmit}
      onBlur={handleBlur}
      className="mt-7 space-y-5"
      aria-label="Đăng ký tài khoản"
    >
      <RoleSelector value={values.role} onChange={(value) => update('role', value)} />
      <AuthField
        id="register-name"
        name="fullName"
        label="Họ và tên"
        autoComplete="name"
        required
        maxLength={100}
        placeholder="Nhập họ và tên của bạn"
        value={values.fullName}
        onChange={(e) => update('fullName', e.target.value)}
        error={errors.fullName}
      />
      <AuthField
        id="register-phone"
        name="phone"
        label="Số điện thoại"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        required
        maxLength={24}
        placeholder="0912 345 678"
        value={values.phone}
        onChange={(e) => update('phone', e.target.value)}
        error={errors.phone}
        hint="Dùng để nhận mã xác thực và liên hệ về tin bạn đăng."
      />
      <AuthField
        id="register-email"
        name="email"
        label="Email"
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        maxLength={254}
        placeholder="ban@example.com"
        value={values.email}
        onChange={(e) => update('email', e.target.value)}
        error={errors.email}
      />
      <PasswordField
        id="register-password"
        name="password"
        label="Mật khẩu"
        autoComplete="new-password"
        required
        maxLength={128}
        minLength={8}
        placeholder="Tạo mật khẩu"
        value={values.password}
        onChange={(e) => update('password', e.target.value)}
        error={errors.password}
        strength
      />
      <PasswordField
        id="register-confirm"
        name="confirmPassword"
        label="Nhắc lại mật khẩu"
        autoComplete="new-password"
        required
        maxLength={128}
        placeholder="Nhập lại mật khẩu"
        value={values.confirmPassword}
        onChange={(e) => update('confirmPassword', e.target.value)}
        error={errors.confirmPassword}
      />
      <div>
        <div className="flex items-start gap-2.5">
          <input
            id="register-consent"
            name="consent"
            type="checkbox"
            checked={values.consent}
            onChange={(e) => update('consent', e.target.checked)}
            required
            aria-invalid={Boolean(errors.consent)}
            aria-describedby={errors.consent ? 'register-consent-error' : undefined}
            className="mt-1 size-[18px] shrink-0 accent-navy"
          />
          <div className="text-sm leading-6 text-muted">
            <label htmlFor="register-consent" className="cursor-pointer">
              Tôi đồng ý với{' '}
            </label>
            <PreviewAction
              label="Điều khoản sử dụng"
              title="Điều khoản sử dụng"
              className="auth-policy-link"
            />{' '}
            và{' '}
            <PreviewAction
              label="Chính sách bảo mật"
              title="Chính sách bảo mật"
              className="auth-policy-link"
            />
            .
          </div>
        </div>
        {errors.consent && (
          <p id="register-consent-error" className="mt-1.5 text-sm text-[#b42318]">
            {errors.consent}
          </p>
        )}
      </div>
      {previewComplete && <AuthPreviewFeedback mode="register" />}
      <button type="submit" className="auth-submit">
        <UserPlus size={18} />
        Tạo tài khoản
      </button>
    </form>
  );
}
