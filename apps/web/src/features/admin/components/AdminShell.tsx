'use client';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Users,
  ShieldCheck,
  CalendarDays,
  BriefcaseBusiness,
  Wallet,
  CreditCard,
  FileText,
  MessageSquare,
} from '@/components/ui/icons';
import type { ReactNode } from 'react';
import { AccountMenu } from '@/components/layout/AccountMenu';
const navigation = [
  { href: '/admin/users', label: 'Quản lý người dùng', icon: Users },
  { href: '/admin/moderation', label: 'Kiểm duyệt tin', icon: ShieldCheck },
  { href: '/admin/appointments', label: 'Danh sách lịch hẹn', icon: CalendarDays },
  { href: '/admin/services', label: 'Dịch vụ', icon: BriefcaseBusiness },
  { href: '/admin/finance', label: 'Tài chính', icon: Wallet },
  { href: '/admin/payments', label: 'Thanh toán', icon: CreditCard },
  { href: '/admin/invoices', label: 'Xuất hóa đơn', icon: FileText },
  { href: '/admin/feedback', label: 'Phản hồi người dùng', icon: MessageSquare },
  { href: '/admin/collaborators', label: 'Cộng tác viên', icon: Users },
];
export function AdminShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const isFinance = path === '/admin/finance';
  const isAccess = path.startsWith('/admin/users');
  return (
    <div className="admin-workspace flex min-h-dvh flex-col bg-canvas text-navy">
      <header className="flex h-[68px] shrink-0 items-center justify-between gap-3 bg-navy px-5 text-white sm:px-6">
        <div className="flex items-center gap-4">
          <Link href="/" aria-label="Dwell — Trang chủ">
            <Image
              src="/brand/logo-reverse.png"
              alt="Dwell"
              width={80}
              height={38}
              className="h-9 w-auto"
              priority
            />
          </Link>
          <span className="border-l border-white/20 pl-4 text-sm font-medium">DWELL Admin</span>
        </div>
        <div className="flex items-center gap-2">
          <AccountMenu />
        </div>
      </header>
      <div className="grid flex-1 grid-rows-[auto_1fr] lg:grid-cols-[232px_minmax(0,1fr)] lg:grid-rows-1">
        <aside className="flex min-w-0 flex-col border-b border-border bg-white lg:border-r lg:border-b-0">
          <p className="px-6 pt-5 pb-2 text-xs font-semibold tracking-widest text-muted">
            QUẢN TRỊ
          </p>
          <nav
            aria-label="Điều hướng quản trị"
            className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible"
          >
            {navigation.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                aria-current={path.startsWith(href) ? 'page' : undefined}
                className={`flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg px-3 text-sm ${path.startsWith(href) ? 'bg-surface font-semibold' : 'hover:bg-surface'}`}
              >
                <Icon size={15} />
                {label}
                {path.startsWith(href) && (
                  <span className="ml-auto size-1.5 rounded-full bg-gold" />
                )}
              </Link>
            ))}
          </nav>
          <p className="mt-auto hidden px-5 py-6 text-xs leading-5 text-muted lg:block">
            {isAccess
              ? 'Quản lý tài khoản thật. Thao tác khóa, đổi vai trò và thu hồi phiên đều được ghi lịch sử.'
              : isFinance
                ? 'Bản dựng giao diện. Số liệu tài chính trong trang là dữ liệu minh họa.'
                : 'Bản dựng giao diện. Tài khoản, tin đăng và hội thoại trong trang là dữ liệu mẫu.'}
          </p>
        </aside>
        <div className="flex min-w-0 flex-col px-4 pt-7 sm:px-7 lg:px-11 lg:pt-8">
          <main id="noi-dung" className="min-w-0 flex-1 pb-6">
            {children}
          </main>
          <footer className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-t border-border py-6">
            <Image
              src="/brand/logo-color.png"
              alt="Dwell"
              width={80}
              height={38}
              className="h-8 w-auto"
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
    </div>
  );
}
