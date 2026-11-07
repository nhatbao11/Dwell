'use client';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  ClipboardList,
  MessageSquare,
  Settings,
  Gift,
  BookOpen,
  Plus,
} from '@/components/ui/icons';
import { AccountMenu } from '@/components/layout/AccountMenu';
import { useLandlord } from './LandlordProvider';
import type { ReactNode } from 'react';
const primaryNavigation = [
  { href: '/landlord', label: 'Tổng quan', icon: LayoutDashboard },
  { href: '/landlord/listings', label: 'Tin đăng', icon: ClipboardList },
  { href: '/landlord/messages', label: 'Tin nhắn liên hệ', icon: MessageSquare },
  { href: '/landlord/settings', label: 'Cài đặt tài khoản', icon: Settings },
];
const accountNavigation = [
  { href: '/landlord/plans', label: 'Gói tin đang dùng', icon: Gift, meta: 'Miễn phí' },
  { href: '/landlord/guide', label: 'Hướng dẫn đăng tin', icon: BookOpen },
];
export function LandlordShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { threads } = useLandlord();
  const unread = threads.filter((t) => t.unread).length;
  return (
    <div className="min-h-dvh bg-surface">
      <header className="bg-navy text-white">
        <div className="mx-auto flex h-[68px] max-w-[1352px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-4 sm:gap-6">
            <Link href="/" aria-label="DWELL — Trang chủ">
              <Image
                src="/brand/logo-reverse.png"
                alt="DWELL"
                width={88}
                height={40}
                className="h-9 w-auto"
                priority
              />
            </Link>
            <span className="hidden border-l border-white/20 pl-6 text-sm text-white/75 sm:block">
              Khu vực chủ nhà
            </span>
          </div>
          <div className="flex items-center gap-2">
            <AccountMenu />
            <Link
              href="/landlord/listings/new"
              className="flex min-h-11 items-center gap-2 rounded-lg bg-gold px-3 text-sm font-semibold text-navy sm:px-4"
            >
              <Plus size={17} />
              <span className="hidden sm:inline">Đăng tin cho thuê</span>
              <span className="sm:hidden">Đăng tin</span>
            </Link>
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-[1352px] lg:grid-cols-[232px_minmax(0,1fr)]">
        <aside className="min-w-0 border-b border-border bg-white lg:min-h-[calc(100dvh-68px)] lg:border-r lg:border-b-0">
          <p className="px-4 pt-3 text-caption text-muted lg:hidden">Không gian chủ nhà</p>
          <nav
            aria-label="Điều hướng chủ nhà"
            className="grid grid-cols-3 gap-1 p-2 sm:grid-cols-6 lg:flex lg:flex-col lg:p-3 lg:py-5"
          >
            {primaryNavigation.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                aria-current={path === href ? 'page' : undefined}
                className={`flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-center text-caption lg:min-h-11 lg:flex-row lg:justify-start lg:gap-2.5 lg:px-3 lg:text-left lg:text-sm ${path === href ? 'bg-info-soft font-semibold text-navy' : 'text-muted hover:bg-surface'}`}
              >
                <Icon size={17} className="shrink-0" />
                <span>{label}</span>
                {href === '/landlord/messages' && unread > 0 && (
                  <span className="rounded bg-error-soft px-1.5 text-caption text-error lg:ml-auto">
                    {unread}
                  </span>
                )}
              </Link>
            ))}
            <div className="col-span-full hidden border-t border-border pt-4 lg:mt-3 lg:block">
              <p className="px-3 pb-2 text-caption uppercase tracking-wide text-muted">Tài khoản</p>
            </div>
            {accountNavigation.map(({ href, label, icon: Icon, meta }) => (
              <Link
                key={href}
                href={href}
                aria-current={path === href ? 'page' : undefined}
                className={`flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-center text-caption lg:min-h-11 lg:flex-row lg:justify-start lg:gap-2.5 lg:px-3 lg:text-left lg:text-sm ${path === href ? 'bg-info-soft font-semibold text-navy' : 'text-muted hover:bg-surface'}`}
              >
                <Icon size={17} className="shrink-0" />
                <span className="flex flex-col items-center lg:items-start">
                  <span>{label}</span>
                  {meta && (
                    <span className="mt-0.5 text-[10px] leading-none font-normal text-muted">
                      {meta}
                    </span>
                  )}
                </span>
              </Link>
            ))}
          </nav>
          <div className="hidden border-t border-border p-3 lg:mt-4 lg:block">
            <div className="rounded-xl border border-border p-3.5">
              <p className="text-sm font-medium text-navy">Cần hỗ trợ?</p>
              <p className="mt-1 text-sm text-muted">Hướng dẫn nhập chi phí và điều kiện thuê.</p>
              <Link href="/landlord/guide" className="text-link mt-3 text-sm font-medium text-navy">
                Xem hướng dẫn →
              </Link>
            </div>
          </div>
        </aside>
        <div className="min-w-0 px-4 py-7 sm:px-8 sm:py-8">
          <main id="noi-dung" className="tenant-workspace min-w-0">
            {children}
          </main>
          <footer className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-border py-6">
            <Image
              src="/brand/logo-color.png"
              alt="DWELL"
              width={64}
              height={30}
              className="h-7 w-auto"
            />
            <p className="max-w-xl text-caption text-muted sm:text-right">
              Tin đăng được lưu vào tài khoản. Thống kê lượt xem và liên hệ chưa được kết nối. Thay
              đổi chỉ dùng để xem trước.
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
}
