'use client';

import Link from 'next/link';
import { SavedRoomCount } from '@/features/rentals/components/state/SavedDataProvider';
import { Fragment, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  Menu,
  ChevronDown,
  LayoutDashboard,
  Settings,
  Search,
  Bookmark,
  MessageSquare,
  CalendarDays,
} from '@/components/ui/icons';
import { contactMessagesHref, viewingAppointmentsHref } from '@/lib/routes';
import { UnreadConversationCount } from '../hooks/useReadConversations';
import type { AccountActivityData } from '../types';

export function AccountSidebar({ activity }: { activity: AccountActivityData }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <aside className="min-w-0 border-b border-border bg-white lg:flex lg:min-h-[calc(100dvh-68px)] lg:flex-col lg:border-r lg:border-b-0">
      <button
        type="button"
        aria-expanded={menuOpen}
        aria-controls="account-navigation"
        onClick={() => setMenuOpen(!menuOpen)}
        className="flex min-h-11 w-full items-center gap-2 px-4 text-xs font-medium text-navy lg:hidden"
      >
        <Menu size={16} /> Khu vực của tôi <ChevronDown size={14} className="ml-auto" />
      </button>
      <nav
        id="account-navigation"
        aria-label="Điều hướng tài khoản"
        className={`${menuOpen ? 'grid' : 'hidden'} grid-cols-3 gap-1 p-2 sm:grid-cols-4 lg:flex lg:flex-col lg:gap-1 lg:p-3 lg:py-5`}
      >
        {[
          { href: '/account', label: 'Tổng quan', mobileLabel: 'Tổng quan', icon: LayoutDashboard },
          {
            href: contactMessagesHref(),
            label: 'Tin nhắn liên hệ',
            mobileLabel: 'Tin nhắn',
            icon: MessageSquare,
          },
          {
            href: viewingAppointmentsHref(),
            label: 'Lịch xem phòng',
            mobileLabel: 'Lịch xem',
            icon: CalendarDays,
          },
          {
            href: '/account/feedback',
            label: 'Gửi phản hồi',
            mobileLabel: 'Phản hồi',
            icon: MessageSquare,
          },
          {
            href: '/account/settings',
            label: 'Cài đặt tài khoản',
            mobileLabel: 'Cài đặt',
            icon: Settings,
          },
          {
            href: '/account/search',
            label: 'Tìm gần công ty',
            mobileLabel: 'Gần công ty',
            icon: Search,
          },
          { href: '/search', label: 'Tất cả phòng', mobileLabel: 'Tìm phòng', icon: Search },
          { href: '/saved', label: 'Đã lưu', mobileLabel: 'Đã lưu', icon: Bookmark },
        ].map(({ href, label, mobileLabel, icon: Icon }) => (
          <Fragment key={href}>
            {href === '/search' && (
              <div className="hidden border-t border-border pt-4 lg:mt-4 lg:block">
                <p className="px-3 pb-2 text-caption uppercase tracking-wide text-muted">Tìm nhà</p>
              </div>
            )}
            <Link
              href={href}
              aria-label={label}
              aria-current={pathname === href ? 'page' : undefined}
              className={`relative flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-center text-caption transition-colors lg:min-h-11 lg:flex-row lg:justify-start lg:gap-2.5 lg:px-3 lg:text-left lg:text-sm ${pathname === href ? 'bg-info-soft font-semibold text-navy ring-1 ring-inset ring-navy/10' : 'text-muted hover:bg-surface hover:text-navy'}`}
            >
              <span className="relative shrink-0">
                <Icon size={18} />
                {href === contactMessagesHref() && (
                  <span className="absolute -top-2 -right-4 rounded-md bg-info-soft px-1.5 text-[11px] font-medium tabular-nums text-navy lg:hidden">
                    <UnreadConversationCount ids={activity.unreadConversationIds} />
                  </span>
                )}
              </span>
              <span className="lg:hidden">{mobileLabel}</span>
              <span className="hidden lg:inline">{label}</span>
              {(href === contactMessagesHref() || href === '/saved') && (
                <span className="ml-auto hidden rounded-md bg-surface px-2 text-caption tabular-nums lg:inline">
                  {href === '/saved' ? (
                    <SavedRoomCount />
                  ) : (
                    <UnreadConversationCount ids={activity.unreadConversationIds} />
                  )}
                </span>
              )}
            </Link>
          </Fragment>
        ))}
      </nav>
      <div className="hidden space-y-4 border-t border-border px-3 pt-4 pb-5 lg:mt-4 lg:block">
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
