import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft } from '@/components/ui/icons';
import { AuthBrandPanel } from './AuthBrandPanel';

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-white lg:grid-cols-[44%_56%] xl:grid-cols-[46%_54%]">
      <div className="hidden min-w-0 bg-navy lg:block">
        <AuthBrandPanel />
      </div>
      <div className="min-w-0">
        <header className="flex min-h-20 items-center justify-between gap-4 border-b border-border px-5 sm:px-8 lg:hidden">
          <Link href="/" aria-label="Dwell — Trang chủ">
            <Image
              src="/brand/logo-color.png"
              alt="DWELL"
              width={88}
              height={40}
              priority
              className="h-9 w-auto"
            />
          </Link>
          <Link href="/search" className="text-link text-sm text-navy">
            <ArrowLeft size={16} />
            Tìm nhà
          </Link>
        </header>
        <main
          id="noi-dung"
          className="mx-auto flex w-full max-w-[560px] flex-col justify-center px-5 py-8 sm:px-10 sm:py-12 lg:min-h-dvh xl:px-14"
        >
          {children}
          <p className="mt-8 border-t border-border pt-4 text-sm leading-relaxed text-muted">
            Bản dựng giao diện · Chưa kết nối xác thực. Đăng nhập/đăng ký tạo phiên giả lập trên tab
            này để thử luồng thao tác. Chưa xác thực qua API; không lưu mật khẩu.
          </p>
        </main>
      </div>
    </div>
  );
}
