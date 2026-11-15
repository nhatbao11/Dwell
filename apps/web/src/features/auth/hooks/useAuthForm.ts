'use client';
import { getErrorMessage } from '@/lib/errors';
import { workspaceRoleForPath } from '@/lib/auth-navigation';
import { useRef, useState, type FormEvent, type FocusEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { login, register, AuthRequestError } from '@/lib/auth-session';
import { UserRole } from '@dwell/types';
import type { AuthFieldName, AuthFormErrors, AuthFormValues, AuthMode } from '../types';
import { normalizePhone, validateAuthForm } from '../utils/validation';
import { useToast } from '@/components/providers/ToastProvider';

const REGISTERED_EMAIL_STORAGE_KEY = 'dwell:registered-email';

function readRegisteredEmailFallback(): string {
  if (typeof window === 'undefined') return '';
  try {
    return sessionStorage.getItem(REGISTERED_EMAIL_STORAGE_KEY)?.trim() || '';
  } catch {
    return '';
  }
}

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
  const emailFromUrl = params.get('email')?.trim() || '';
  const [values, setValues] = useState<AuthFormValues>(() => {
    const initialEmail = emailFromUrl || (mode === 'login' ? readRegisteredEmailFallback() : '');
    return {
      ...initialValues,
      email: initialEmail,
      identifier: initialEmail,
      role:
        params.get('role') === UserRole.LANDLORD || params.get('next')?.startsWith('/landlord')
          ? UserRole.LANDLORD
          : UserRole.TENANT,
    };
  });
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
        message: 'Kiểm tra các mục báo lỗi.',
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
        const normalizedEmail = values.email.trim().toLowerCase();
        const user = await register({
          fullName: values.fullName.trim(),
          phone: normalizePhone(values.phone),
          email: normalizedEmail,
          password: values.password,
          initialRole: values.role,
        });
        const registeredEmail = (user.email || normalizedEmail).trim().toLowerCase();
        try {
          sessionStorage.setItem(REGISTERED_EMAIL_STORAGE_KEY, registeredEmail);
        } catch {
          /* UI convenience only. */
        }
        const query = new URLSearchParams({
          registered: '1',
          email: registeredEmail,
          role: values.role,
        });
        const destination = params.get('next');
        if (destination) query.set('next', destination);
        setValues((current) => ({ ...current, password: '', confirmPassword: '' }));
        notify({
          id: 'auth-register',
          tone: 'success',
          message: 'Đã đăng ký. Hãy đăng nhập.',
        });
        router.replace(`/login?${query}`);
      } else {
        await login(
          { email: values.identifier.trim().toLowerCase(), password: values.password },
          workspaceRoleForPath(params.get('next')) || params.get('role'),
        );
        try {
          sessionStorage.removeItem(REGISTERED_EMAIL_STORAGE_KEY);
        } catch {
          /* ignore */
        }
        setValues((current) => ({ ...current, password: '' }));
        notify({
          id: 'auth-login',
          tone: 'success',
          message: 'Đăng nhập thành công.',
        });
        router.replace('/');
      }
    } catch (cause) {
      if (cause instanceof AuthRequestError && cause.code === 'EMAIL_ALREADY_EXISTS')
        setErrors((current) => ({
          ...current,
          email: 'Thử email khác hoặc đăng nhập với email này.',
        }));
      const message = getErrorMessage(
        cause,
        mode === 'login' ? 'Không đăng nhập được.' : 'Không đăng ký được.',
      );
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
