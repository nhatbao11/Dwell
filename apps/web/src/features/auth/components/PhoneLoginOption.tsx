'use client';

import { useState, type FormEvent } from 'react';
import { Smartphone } from 'lucide-react';
import { DialogAction } from '@/components/ui/DialogAction';
import { AuthField } from './AuthField';
import { isValidPhone } from '../utils/validation';

export function PhoneLoginOption() {
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [complete, setComplete] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValidPhone(phone)) {
      setError('Nhập số điện thoại hợp lệ, ví dụ 0912 345 678.');
      event.currentTarget.querySelector('input')?.focus();
      return;
    }
    setComplete(true);
  }

  return (
    <div className="mt-5">
      <div className="mb-4 flex items-center gap-3 text-sm text-muted">
        <span className="h-px flex-1 bg-border" aria-hidden="true" />
        <span>hoặc</span>
        <span className="h-px flex-1 bg-border" aria-hidden="true" />
      </div>
      <DialogAction
        title="Đăng nhập bằng số điện thoại"
        label={
          <>
            <Smartphone size={16} className="shrink-0" />
            <span>Đăng nhập bằng mã gửi tới số điện thoại</span>
          </>
        }
        className="button-outline w-full gap-2 px-3 text-sm"
      >
        <form
          method="post"
          action="#"
          noValidate
          onSubmit={submit}
          className="space-y-5"
          aria-label="Đăng nhập bằng mã điện thoại"
        >
          <p className="text-body text-muted">
            Nhập số điện thoại của bạn để tiếp tục đăng nhập bằng mã xác thực.
          </p>
          <AuthField
            id="phone-login-number"
            name="phone"
            label="Số điện thoại"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            maxLength={24}
            placeholder="0912 345 678"
            value={phone}
            error={error}
            onChange={(event) => {
              setPhone(event.target.value);
              setError('');
              setComplete(false);
            }}
          />
          {complete && (
            <p role="status" className="rounded-lg bg-surface p-4 text-sm leading-6 text-navy">
              Đây là bản dựng giao diện. Chưa gửi mã xác thực hoặc tạo phiên đăng nhập.
            </p>
          )}
          <button type="submit" className="auth-submit">
            Nhận mã xác thực
          </button>
        </form>
      </DialogAction>
    </div>
  );
}
