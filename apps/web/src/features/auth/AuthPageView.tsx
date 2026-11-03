'use client';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { LoginForm } from './components/LoginForm';
import { RegisterForm } from './components/RegisterForm';
import type { AuthMode } from './types';

export function AuthPageView({ mode }: { mode: AuthMode }) {
  const params = useSearchParams();
  const suffix = params.toString() ? `?${params}` : '';
  const register = mode === 'register';
  return (
    <>
      <div>
        <p className="mb-3 text-sm font-medium tracking-wide text-muted">CHÀO MỪNG ĐẾN VỚI DWELL</p>
        <h1 className="text-[28px] leading-tight font-semibold tracking-tight text-navy sm:text-[32px]">
          {register ? 'Tạo tài khoản' : 'Chào mừng bạn trở lại'}
        </h1>
        <p className="mt-3 text-[15px] leading-7 text-muted">
          {register
            ? 'Một tài khoản dùng cho cả việc tìm nhà và đăng tin cho thuê.'
            : 'Đăng nhập để tiếp tục hành trình tìm một nơi thuộc về bạn.'}
        </p>
      </div>
      {register ? <RegisterForm /> : <LoginForm />}
      <Link
        href="/explore"
        className="mt-5 inline-flex min-h-11 items-center text-sm font-medium text-navy underline underline-offset-4"
      >
        Khám phá các khu vực · Admin và CTV →
      </Link>
      <p className="mt-6 text-sm text-muted">
        {register ? 'Đã có tài khoản? ' : 'Chưa có tài khoản? '}
        <Link
          href={`${register ? '/login' : '/register'}${suffix}`}
          className="inline-flex min-h-11 items-center font-semibold text-navy underline decoration-navy/30 underline-offset-4 hover:decoration-navy"
        >
          {register ? 'Đăng nhập' : 'Đăng ký'}
        </Link>
      </p>
    </>
  );
}
