'use client';

import { useState, type FormEvent, type FocusEvent } from 'react';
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
  const [values, setValues] = useState(initialValues);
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
    // No request, token, cookie or browser storage: this is a UI preview only.
  }
  return { values, errors, previewComplete, update, handleBlur, handleSubmit };
}
