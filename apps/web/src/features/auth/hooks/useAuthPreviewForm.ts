'use client';

import { useState, type FormEvent, type FocusEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { startDemoSession, safeDemoDestination, type DemoRole } from '@/lib/demo-session';
import { UserRole } from '@dwell/types';
import type { AuthFieldName, AuthFormErrors, AuthFormValues, AuthMode } from '../types';
import { validateAuthForm } from '../utils/validation';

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
export function useAuthPreviewForm(mode: AuthMode) {
  const router = useRouter();
  const params = useSearchParams();
  const [values, setValues] = useState<AuthFormValues>(() => ({
    ...initialValues,
    role:
      params.get('role') === UserRole.LANDLORD || params.get('next')?.startsWith('/landlord')
        ? UserRole.LANDLORD
        : UserRole.TENANT,
  }));
  const [errors, setErrors] = useState<AuthFormErrors>({});
  const [previewComplete, setPreviewComplete] = useState(false);
  function update<K extends keyof AuthFormValues>(name: K, value: AuthFormValues[K]) {
    setValues((current) => ({ ...current, [name]: value }));
    setPreviewComplete(false);
    setErrors((current) => ({
      ...current,
      [name]: undefined,
      ...(name === 'password' ? { confirmPassword: undefined } : {}),
    }));
  }
  function handleBlur(event: FocusEvent<HTMLFormElement>) {
    if (!(event.target instanceof HTMLInputElement) || event.target.name === 'role') return;
    const name = event.target.name as AuthFieldName;
    if (name in initialValues) {
      const next = validateAuthForm(values, mode);
      setErrors((current) => ({ ...current, [name]: next[name] }));
    }
  }
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = validateAuthForm(values, mode);
    setErrors(next);
    setPreviewComplete(Object.keys(next).length === 0);
    const form = event.currentTarget;
    if (Object.keys(next).length)
      requestAnimationFrame(() => {
        form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      });
    if (!Object.keys(next).length) {
      const session = startDemoSession({
        identifier: mode === 'register' ? values.email : values.identifier,
        name: mode === 'register' ? values.fullName : undefined,
        phone: mode === 'register' ? values.phone : undefined,
        email: mode === 'register' ? values.email : undefined,
        role: values.role,
      });
      router.replace(safeDemoDestination(params.get('next'), session.role));
    }
  }
  function loginDemo(role: DemoRole) {
    const session = startDemoSession({
      identifier: role === UserRole.LANDLORD ? 'chu-nha@dwell.demo' : 'nguoi-thue@dwell.demo',
      role,
      sample: true,
    });
    router.replace(safeDemoDestination(params.get('next'), session.role));
  }
  return { loginDemo, values, errors, previewComplete, update, handleBlur, handleSubmit };
}
