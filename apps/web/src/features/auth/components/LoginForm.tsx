'use client';

import { UserRole } from '@dwell/types';
import { LogIn } from '@/components/ui/icons';
import { DialogAction } from '@/components/ui/DialogAction';
import { AuthField } from './AuthField';
import { PasswordField } from './PasswordField';
import { PhoneLoginOption } from './PhoneLoginOption';
import { ForgotPasswordForm } from './ForgotPasswordForm';
import { useAuthPreviewForm } from '../hooks/useAuthPreviewForm';

export function LoginForm() {
  const { loginDemo, values, errors, update, handleBlur, handleSubmit } =
    useAuthPreviewForm('login');
  return (
    <>
      <div className="mt-5 rounded-xl border border-border bg-surface p-4">
        <p className="text-sm font-medium text-navy">Trải nghiệm bằng tài khoản mẫu</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => loginDemo(UserRole.TENANT)}
            className="button-outline text-sm"
          >
            Người thuê
          </button>
          <button
            type="button"
            onClick={() => loginDemo(UserRole.LANDLORD)}
            className="button-outline text-sm"
          >
            Chủ nhà
          </button>
        </div>
        <p className="mt-2 text-caption text-muted">
          Hoặc nhập thông tin bên dưới để tạo phiên giả lập. Mật khẩu không được lưu hay xác thực.
        </p>
      </div>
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
        <fieldset>
          <legend className="auth-label">Không gian muốn sử dụng</legend>
          <div className="mt-2 flex flex-wrap gap-4">
            {(
              [
                { role: UserRole.TENANT, label: 'Tìm nhà' },
                { role: UserRole.LANDLORD, label: 'Cho thuê nhà' },
              ] as const
            ).map((o) => (
              <label
                key={o.role}
                className="flex min-h-11 cursor-pointer items-center gap-2 text-sm"
              >
                <input
                  type="radio"
                  name="role"
                  checked={values.role === o.role}
                  onChange={() => update('role', o.role)}
                  className="size-4 accent-navy"
                />
                {o.label}
              </label>
            ))}
          </div>
        </fieldset>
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
      <PhoneLoginOption role={values.role} />
    </>
  );
}
