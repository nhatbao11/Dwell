import { CircleAlert } from 'lucide-react';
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
      {error && (
        <p
          id={`${id}-error`}
          className="mt-1.5 flex items-start gap-1.5 text-sm leading-relaxed text-[#b42318]"
        >
          <CircleAlert size={15} className="mt-0.5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
