'use client';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';
import {
  Users,
  ShieldCheck,
  CalendarDays,
  BriefcaseBusiness,
  Wallet,
  CreditCard,
  FileText,
  MessageSquare,
  Settings,
} from '@/components/ui/icons';
import { AccountMenu } from '@/components/layout/AccountMenu';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';

const navigation = [
  {
    href: '/admin/users',
    label: 'Quản lý người dùng',
    mobileLabel: 'Người dùng',
    icon: Users,
  },
  {
    href: '/admin/moderation',
    label: 'Kiểm duyệt tin',
    mobileLabel: 'Kiểm duyệt',
    icon: ShieldCheck,
  },
  {
    href: '/admin/appointments',
    label: 'Danh sách lịch hẹn',
    mobileLabel: 'Lịch hẹn',
    icon: CalendarDays,
  },
  { href: '/admin/services', label: 'Dịch vụ', mobileLabel: 'Dịch vụ', icon: BriefcaseBusiness },
  { href: '/admin/finance', label: 'Tài chính', mobileLabel: 'Tài chính', icon: Wallet },
  { href: '/admin/payments', label: 'Thanh toán', mobileLabel: 'Thanh toán', icon: CreditCard },
  { href: '/admin/invoices', label: 'Xuất hóa đơn', mobileLabel: 'Hóa đơn', icon: FileText },
  {
    href: '/admin/feedback',
    label: 'Phản hồi người dùng',
    mobileLabel: 'Phản hồi',
    icon: MessageSquare,
  },
  {
    href: '/admin/collaborators',
    label: 'Cộng tác viên',
    mobileLabel: 'Cộng tác viên',
    icon: Users,
  },
  {
    href: '/admin/settings',
    label: 'Cài đặt tài khoản',
    mobileLabel: 'Cài đặt',
    icon: Settings,
  },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    navRef.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' });
  }, [path]);

  const isFinance = path === '/admin/finance';
  const isAccess =
    path.startsWith('/admin/users') ||
    path.startsWith('/admin/settings') ||
    path.startsWith('/admin/moderation') ||
    path.startsWith('/admin/appointments') ||
    path.startsWith('/admin/services') ||
    path.startsWith('/admin/finance') ||
    path.startsWith('/admin/feedback');

  return (
    <div className="admin-workspace has-mobile-bottom-nav flex min-h-dvh flex-col bg-canvas text-navy">
      <header className="sticky top-0 z-30 flex h-[52px] shrink-0 items-center justify-between gap-2.5 bg-navy px-3.5 text-white sm:h-16 sm:gap-3 sm:px-6 lg:h-[68px]">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <Link href="/" aria-label="Dwell — Trang chủ" className="shrink-0">
            <Image
              src="/brand/logo-reverse.png"
              alt="Dwell"
              width={80}
              height={38}
              className="h-7 w-auto sm:h-8 lg:h-9"
              priority
            />
          </Link>
          <span className="truncate border-l border-white/20 pl-3 text-xs font-medium sm:pl-4 sm:text-sm">
            DWELL Admin
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <AccountMenu />
        </div>
      </header>
      <div className="grid flex-1 grid-rows-[auto_1fr] lg:grid-cols-[232px_minmax(0,1fr)] lg:grid-rows-1">
        <aside className="hidden min-w-0 flex-col border-r border-border bg-white lg:flex">
          <div className="lg:sticky lg:top-[68px] lg:flex lg:min-h-[calc(100dvh-68px)] lg:flex-col">
            <p className="hidden px-5 pt-5 pb-2 text-xs font-semibold tracking-widest text-muted lg:block">
              QUẢN TRỊ
            </p>
            <nav
              ref={navRef}
              aria-label="Điều hướng quản trị"
              className="quick-areas flex items-center gap-1 overflow-x-auto px-2.5 py-1.5 sm:gap-1.5 sm:px-3 sm:py-2 lg:flex-col lg:items-stretch lg:gap-1 lg:overflow-visible lg:px-3 lg:pb-3"
            >
              {navigation.map(({ href, label, mobileLabel, icon: Icon }) => {
                const active = path.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-label={label}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs whitespace-nowrap transition-colors sm:min-h-9 sm:px-3 sm:text-[13px] lg:min-h-11 lg:shrink lg:gap-2.5 lg:text-sm lg:whitespace-normal ${active ? 'bg-info-soft font-semibold text-navy ring-1 ring-inset ring-navy/10 lg:bg-surface lg:ring-0' : 'text-muted hover:bg-surface hover:text-navy lg:text-navy'}`}
                  >
                    <Icon size={14} className="shrink-0 sm:size-[15px]" />
                    <span className="lg:hidden">{mobileLabel}</span>
                    <span className="hidden lg:inline">{label}</span>
                    {active && (
                      <span className="hidden size-1.5 rounded-full bg-gold lg:ml-auto lg:inline-block" />
                    )}
                  </Link>
                );
              })}
            </nav>
            <p className="mt-auto hidden px-5 py-6 text-xs leading-5 text-muted lg:block">
              {isAccess
                ? 'Quản lý tài khoản thật. Thao tác khóa, đổi vai trò và thu hồi phiên đều được ghi lịch sử.'
                : isFinance
                  ? 'Bản dựng giao diện. Số liệu tài chính trong trang là dữ liệu minh họa.'
                  : 'Bản dựng giao diện. Tài khoản, tin đăng và hội thoại trong trang là dữ liệu mẫu.'}
            </p>
          </div>
        </aside>
        <div className="flex min-w-0 flex-col px-4 pt-5 sm:px-6 sm:pt-7 lg:px-8 lg:pt-8 xl:px-11">
          <main id="noi-dung" className="min-w-0 flex-1 pb-6">
            {children}
          </main>
          <footer className="hidden shrink-0 flex-wrap items-center justify-between gap-4 border-t border-border py-5 sm:flex sm:py-6">
            <Image
              src="/brand/logo-color.png"
              alt="Dwell"
              width={80}
              height={38}
              className="h-7 w-auto sm:h-8"
            />
            <p className="max-w-2xl text-xs leading-5 text-muted sm:text-right">
              {isAccess
                ? 'Dữ liệu tài khoản từ hệ thống. Các thay đổi quản trị được ghi lại trong lịch sử.'
                : isFinance
                  ? 'Bản dựng giao diện. Doanh số, phễu thanh toán, đối soát và hóa đơn trong trang là dữ liệu minh họa; DWELL không ghi nhận doanh thu kế toán hay giao dịch thật tại đây.'
                  : 'Bản dựng giao diện. Thao tác quản trị chỉ thay đổi dữ liệu mẫu trong trang, không tác động tài khoản thật.'}
            </p>
          </footer>
        </div>
      </div>
      <MobileBottomNav />
    </div>
  );
}
