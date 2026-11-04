'use client';

import { useState } from 'react';
import { Eye, EyeOff } from '@/components/ui/icons';
import { AuthField, type AuthFieldProps } from './AuthField';
import { getPasswordStrength } from '../utils/validation';

export function PasswordField({
  strength = false,
  ...props
}: AuthFieldProps & { strength?: boolean }) {
  const [visible, setVisible] = useState(false);
  const password = String(props.value || '');
  const { score, label } = getPasswordStrength(password);
  const hint = strength ? (
    <>
      {password && (
        <div className="mb-1.5 flex gap-1.5" aria-hidden="true">
          {[1, 2, 3].map((segment) => (
            <span
              key={segment}
              className={`h-1 flex-1 rounded-full ${segment <= score ? (score === 3 ? 'bg-[#18734a]' : 'bg-gold') : 'bg-border'}`}
            />
          ))}
        </div>
      )}
      {password
        ? `Độ mạnh: ${label.toLowerCase()} · tối thiểu 15 ký tự`
        : 'Dùng ít nhất 15 ký tự. Nên kết hợp chữ, số và ký tự đặc biệt.'}
    </>
  ) : (
    props.hint
  );
  return (
    <AuthField
      {...props}
      type={visible ? 'text' : 'password'}
      hint={hint}
      trailing={
        <button
          type="button"
          className="absolute top-0 right-0 flex size-12 items-center justify-center rounded-lg text-muted hover:text-navy"
          aria-label={`${visible ? 'Ẩn' : 'Hiện'} ${props.label.toLowerCase()}`}
          aria-pressed={visible}
          aria-controls={props.id}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      }
    />
  );
}
