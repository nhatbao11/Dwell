'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Settings,
  Search,
  Heart,
  ArrowRightLeft,
  MessageSquare,
  CalendarDays,
} from 'lucide-react';
import { contactMessagesHref, viewingAppointmentsHref } from '@/lib/routes';
import { UnreadConversationCount } from '../hooks/useReadConversations';
import type { AccountActivityData } from '../types';

export function AccountSidebar({
  savedCount,
  activity,
}: {
  savedCount: number;
  activity: AccountActivityData;
}) {
  const pathname = usePathname();
  return (
    <aside className="min-w-0 border-b border-border bg-white lg:flex lg:min-h-[calc(100dvh-68px)] lg:flex-col lg:border-r lg:border-b-0">
      <nav
        aria-label="Điều hướng tài khoản"
        className="flex gap-1 overflow-x-auto whitespace-nowrap p-3 lg:flex-col lg:gap-1 lg:overflow-visible lg:py-5"
      >
        {[{ href: '/account', label: 'Tổng quan', icon: LayoutDashboard }].map(
          ({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? 'page' : undefined}
              className={`flex min-h-11 items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm ${pathname === href ? 'bg-[#eef3fa] font-medium text-navy' : 'text-muted hover:bg-surface'}`}
            >
              <Icon size={17} />
              {label}
            </Link>
          ),
        )}
        <Link
          href={contactMessagesHref()}
          aria-current={pathname === '/account/messages' ? 'page' : undefined}
          className={`account-nav-action ${pathname === '/account/messages' ? 'bg-[#eef3fa] font-medium text-navy' : ''}`}
        >
          <MessageSquare size={17} className="shrink-0" />
          Tin nhắn liên hệ
          <span className="ml-auto rounded-md bg-surface px-2 text-caption tabular-nums">
            <UnreadConversationCount ids={activity.unreadConversationIds} />
          </span>
        </Link>
        <Link
          href={viewingAppointmentsHref()}
          aria-current={pathname === '/account/viewings' ? 'page' : undefined}
          className={`account-nav-action ${pathname === '/account/viewings' ? 'bg-[#eef3fa] font-medium text-navy' : ''}`}
        >
          <CalendarDays size={17} className="shrink-0" />
          Lịch xem phòng
        </Link>
        <Link
          href="/account/settings"
          aria-current={pathname === '/account/settings' ? 'page' : undefined}
          className={`account-nav-action ${pathname === '/account/settings' ? 'bg-[#eef3fa] font-medium text-navy' : ''}`}
        >
          <Settings size={17} className="shrink-0" />
          Cài đặt tài khoản
        </Link>
        <div className="hidden border-t border-border pt-4 lg:mt-4 lg:block">
          <p className="px-3 text-caption tracking-wide text-muted uppercase">Tìm nhà</p>
        </div>
        <Link href="/search" className="account-nav-action">
          <Search size={17} />
          Tìm nhà
        </Link>
        <Link href="/saved" className="account-nav-action">
          <Heart size={17} />
          Đã lưu
          <span className="ml-auto rounded-md bg-surface px-2 text-caption tabular-nums">
            {savedCount}
          </span>
        </Link>
      </nav>
      <div className="hidden space-y-4 px-3 pb-5 lg:mt-auto lg:block">
        <Link href="/#chu-nha" className="account-nav-action">
          <ArrowRightLeft size={17} />
          Khu vực chủ nhà
        </Link>
        <div className="rounded-xl border border-border p-3.5">
          <p className="text-sm font-medium text-navy">Cần hỗ trợ?</p>
          <p className="mt-1 text-label text-muted">Hướng dẫn xem nhà và điều kiện thuê.</p>
          <p className="mt-3 font-semibold tabular-nums text-navy">1900 6789</p>
          <p className="text-caption text-muted">8:00–18:00 hằng ngày</p>
          <p className="mt-2 text-caption text-muted">Thông tin liên hệ mẫu, chưa hoạt động.</p>
        </div>
      </div>
    </aside>
  );
}
