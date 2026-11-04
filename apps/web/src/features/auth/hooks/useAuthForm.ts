'use client';
import { workspaceRoleForPath } from '@/lib/auth-navigation';
import { useRef, useState, type FormEvent, type FocusEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { login, register, safeDestination, AuthRequestError } from '@/lib/auth-session';
import { UserRole } from '@dwell/types';
import type { AuthFieldName, AuthFormErrors, AuthFormValues, AuthMode } from '../types';
import { normalizePhone, validateAuthForm } from '../utils/validation';
import { useToast } from '@/components/providers/ToastProvider';

const initialValues: AuthFormValues = {
  fullName: '',
  phone: '',
  email: '',
  identifier: '',
  password: '',
  confirmPassword: '',
  consent: false,
  role: UserRole.TENANT,
};
export function useAuthForm(mode: AuthMode) {
  const { notify } = useToast();
  const router = useRouter();
  const params = useSearchParams();
  const [values, setValues] = useState<AuthFormValues>(() => ({
    ...initialValues,
    identifier: params.get('email') || '',
    role:
      params.get('role') === UserRole.LANDLORD || params.get('next')?.startsWith('/landlord')
        ? UserRole.LANDLORD
        : UserRole.TENANT,
  }));
  const [errors, setErrors] = useState<AuthFormErrors>({});
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);
  function update<K extends keyof AuthFormValues>(name: K, value: AuthFormValues[K]) {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({
      ...current,
      [name]: undefined,
      ...(name === 'password' ? { confirmPassword: undefined } : {}),
    }));
  }
  function handleBlur(event: FocusEvent<HTMLFormElement>) {
    if (!(event.target instanceof HTMLInputElement) || event.target.name === 'role') return;
    const name = event.target.name as AuthFieldName;
    if (name in initialValues)
      setErrors((current) => ({ ...current, [name]: validateAuthForm(values, mode)[name] }));
  }
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const next = validateAuthForm(values, mode);
    setErrors(next);
    const form = event.currentTarget;
    if (Object.keys(next).length) {
      notify({
        id: `auth-${mode}`,
        tone: 'error',
        message: 'Vui lòng kiểm tra và điền đầy đủ thông tin được đánh dấu.',
      });
      requestAnimationFrame(() =>
        form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    submitting.current = true;
    setPending(true);
    try {
      if (mode === 'register') {
        const user = await register({
          fullName: values.fullName.trim(),
          phone: normalizePhone(values.phone),
          email: values.email.trim().toLowerCase(),
          password: values.password,
          initialRole: values.role,
        });
        const query = new URLSearchParams({
          registered: '1',
          email: user.email,
          role: values.role,
        });
        const destination = params.get('next');
        if (destination) query.set('next', destination);
        setValues((current) => ({ ...current, password: '', confirmPassword: '' }));
        notify({
          id: 'auth-register',
          tone: 'success',
          message: 'Đăng ký thành công! Đăng nhập để bắt đầu sử dụng Dwell.',
        });
        router.replace(`/login?${query}`);
      } else {
        const session = await login(
          { email: values.identifier.trim().toLowerCase(), password: values.password },
          workspaceRoleForPath(params.get('next')) || params.get('role'),
        );
        setValues((current) => ({ ...current, password: '' }));
        notify({
          id: 'auth-login',
          tone: 'success',
          message: 'Đăng nhập thành công. Chào mừng bạn trở lại!',
        });
        router.replace(safeDestination(params.get('next'), session));
        router.refresh();
      }
    } catch (cause) {
      if (cause instanceof AuthRequestError && cause.code === 'EMAIL_ALREADY_EXISTS')
        setErrors((current) => ({
          ...current,
          email: 'Thử email khác hoặc đăng nhập với email này.',
        }));
      const message = cause instanceof Error ? cause.message : 'Không thể hoàn thành yêu cầu.';
      notify({ id: `auth-${mode}`, tone: 'error', message });
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }
  return {
    values,
    errors,
    pending,
    update,
    handleBlur,
    handleSubmit,
  };
}
