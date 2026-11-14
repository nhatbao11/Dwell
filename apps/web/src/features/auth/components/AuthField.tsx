import { FieldError } from '@/components/ui/FieldError';
import type { InputHTMLAttributes, ReactNode } from 'react';

export interface AuthFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  trailing?: ReactNode;
}
export function AuthField({
  id,
  label,
  error,
  hint,
  trailing,
  className = '',
  ...input
}: AuthFieldProps) {
  const description = [hint ? `${id}-hint` : '', error ? `${id}-error` : '']
    .filter(Boolean)
    .join(' ');
  return (
    <div>
      <label htmlFor={id} className="auth-label">
        {label}
      </label>
      <div className="relative mt-1.5">
        <input
          {...input}
          autoCapitalize={input.type === 'email' ? 'none' : input.autoCapitalize}
          autoCorrect={input.type === 'email' ? 'off' : input.autoCorrect}
          spellCheck={input.type === 'email' ? false : input.spellCheck}
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={description || undefined}
          className={`auth-input ${trailing ? 'pr-12' : ''} ${className}`}
        />
        {trailing}
      </div>
      {hint && (
        <div id={`${id}-hint`} className="mt-1.5 text-sm leading-relaxed text-muted">
          {hint}
        </div>
      )}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}
