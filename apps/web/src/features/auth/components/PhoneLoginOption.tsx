'use client';

import { useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { startDemoSession, safeDemoDestination, type DemoRole } from '@/lib/demo-session';
import { UserRole } from '@dwell/types';
import { Smartphone } from 'lucide-react';
import { DialogAction } from '@/components/ui/DialogAction';
import { AuthField } from './AuthField';
import { isValidPhone } from '../utils/validation';

export function PhoneLoginOption({ role = UserRole.TENANT }: { role?: DemoRole }) {
  const router = useRouter();
  const params = useSearchParams();
  const [otp, setOtp] = useState('');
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
    if (complete) {
      if (otp !== '123456') {
        setError('Mã mẫu chưa đúng. Dùng 123456.');
        return;
      }
      const session = startDemoSession({ identifier: phone, phone, role });
      event.currentTarget.closest('dialog')?.close();
      router.replace(safeDemoDestination(params.get('next'), session.role));
      return;
    }
    setError('');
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
            error={complete ? undefined : error}
            onChange={(event) => {
              setPhone(event.target.value);
              setError('');
              setComplete(false);
            }}
          />
          {complete && (
            <p role="status" className="rounded-lg bg-surface p-4 text-sm leading-6 text-navy">
              Mã giả lập: 123456. Không có SMS nào được gửi. Nhập mã này để mở phiên trải nghiệm.
            </p>
          )}
          {complete && (
            <AuthField
              id="phone-login-code"
              name="otp"
              label="Mã xác thực mẫu"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={otp}
              error={error}
              onChange={(e) => {
                setOtp(e.target.value);
                setError('');
              }}
              maxLength={6}
            />
          )}
          <button type="submit" className="auth-submit">
            {complete ? 'Đăng nhập bằng mã mẫu' : 'Nhận mã xác thực mẫu'}
          </button>
        </form>
      </DialogAction>
    </div>
  );
}
