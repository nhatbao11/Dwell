import type { AuthFormErrors, AuthFormValues, AuthMode } from '../types';

export function isValidPhone(value: string): boolean {
  return /^(?:0|\+84)[35789]\d{8}$/.test(value.replace(/[\s.-]/g, ''));
}
export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}
/** UX validation only. The independent REST API will enforce account rules. */
export function validateAuthForm(values: AuthFormValues, mode: AuthMode): AuthFormErrors {
  const errors: AuthFormErrors = {};
  if (mode === 'login') {
    if (!values.identifier.trim()) errors.identifier = 'Nhập số điện thoại hoặc email của bạn.';
    else if (!isValidPhone(values.identifier) && !isValidEmail(values.identifier))
      errors.identifier = 'Nhập số điện thoại Việt Nam hoặc địa chỉ email hợp lệ.';
  } else {
    if (values.fullName.trim().length < 2) errors.fullName = 'Nhập họ và tên, tối thiểu 2 ký tự.';
    else if (values.fullName.trim().length > 100)
      errors.fullName = 'Họ và tên không quá 100 ký tự.';
    if (!isValidPhone(values.phone))
      errors.phone = 'Nhập số điện thoại hợp lệ, ví dụ 0912 345 678.';
    if (!isValidEmail(values.email)) errors.email = 'Nhập địa chỉ email hợp lệ.';
    if (values.password.length < 8) errors.password = 'Mật khẩu cần ít nhất 8 ký tự.';
    if (!values.confirmPassword) errors.confirmPassword = 'Nhập lại mật khẩu để xác nhận.';
    else if (values.confirmPassword !== values.password)
      errors.confirmPassword = 'Mật khẩu nhập lại chưa khớp.';
    if (!values.consent) errors.consent = 'Bạn cần đồng ý với điều khoản và chính sách bảo mật.';
  }
  if (!values.password.trim()) errors.password = 'Nhập mật khẩu của bạn.';
  else if (values.password.length > 128) errors.password = 'Mật khẩu không quá 128 ký tự.';
  return errors;
}

export function getPasswordStrength(password: string) {
  const score =
    password.length < 8
      ? 0
      : 1 +
        Number(/[a-zA-Z]/.test(password) && /\d/.test(password)) +
        Number(/[^a-zA-Z0-9\s]/.test(password));
  return { score, label: ['Chưa đủ 8 ký tự', 'Yếu', 'Khá', 'Tốt'][score] };
}
