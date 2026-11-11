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
        <header className="flex min-h-16 items-center justify-between gap-4 border-b border-border px-4 sm:min-h-20 sm:px-8 lg:hidden">
          <Link href="/" aria-label="Dwell — Trang chủ">
            <Image
              src="/brand/logo-color.png"
              alt="DWELL"
              width={88}
              height={40}
              priority
              className="h-8 w-auto sm:h-9"
            />
          </Link>
          <Link href="/search" className="text-link text-sm text-navy">
            <ArrowLeft size={16} />
            Tìm nhà
          </Link>
        </header>
        <main
          id="noi-dung"
          className="mx-auto flex w-full max-w-[560px] flex-col justify-center px-4 py-6 sm:px-10 sm:py-12 lg:min-h-dvh xl:px-14"
        >
          {children}
          <p className="mt-8 border-t border-border pt-4 text-sm leading-relaxed text-muted">
            Tài khoản, tin đăng, tin nhắn và lịch hẹn được đồng bộ và bảo mật trên hệ thống DWELL.
          </p>
        </main>
      </div>
    </div>
  );
}
