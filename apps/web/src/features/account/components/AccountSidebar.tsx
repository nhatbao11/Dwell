'use client';
import { SUPPORT_PHONE, SUPPORT_PHONE_LABEL } from '@/config/contact';

import Link from 'next/link';
import { SavedRoomCount } from '@/features/rentals/components/state/SavedDataProvider';
import { Fragment, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Settings,
  Search,
  Bookmark,
  MessageSquare,
  CalendarDays,
  Flag,
} from '@/components/ui/icons';
import { contactMessagesHref, viewingAppointmentsHref } from '@/lib/routes';
import { useLiveUnreadCount } from '../hooks/useLiveUnreadCount';

export function AccountSidebar() {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  // Live unread count từ API + localStorage, không dùng SSR mock
  const unreadCount = useLiveUnreadCount();

  useEffect(() => {
    navRef.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' });
  }, [pathname]);

  return (
    <aside className="hidden min-w-0 border-r border-border bg-white lg:block">
      <div className="lg:sticky lg:top-[68px]">
        <nav
          ref={navRef}
          id="account-navigation"
          aria-label="Điều hướng tài khoản"
          className="quick-areas flex items-center gap-1 overflow-x-auto px-2.5 py-1.5 sm:gap-1.5 sm:px-3 sm:py-2 lg:flex-col lg:items-stretch lg:gap-1 lg:overflow-visible lg:px-3 lg:pt-7 lg:pb-4 sm:lg:pt-8"
        >
          {[
            {
              href: '/account',
              label: 'Tổng quan',
              mobileLabel: 'Tổng quan',
              icon: LayoutDashboard,
            },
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
              icon: Flag,
            },
            {
              href: '/account/settings',
              label: 'Cài đặt tài khoản',
              mobileLabel: 'Cài đặt',
              icon: Settings,
            },
            {
              href: '/account/search',
              label: 'Tìm nhà',
              mobileLabel: 'Gần nơi làm',
              icon: Search,
            },
            { href: '/saved', label: 'Đã lưu', mobileLabel: 'Đã lưu', icon: Bookmark },
          ].map(({ href, label, mobileLabel, icon: Icon }) => {
            const isActive =
              href === '/account'
                ? pathname === '/account'
                : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Fragment key={href}>
                {href === '/account/search' && (
                  <>
                    <span
                      aria-hidden="true"
                      className="mx-0.5 h-5 shrink-0 border-l border-border lg:hidden"
                    />
                    <div className="hidden border-t border-border pt-4 lg:mt-4 lg:block">
                      <p className="px-3 pb-2 text-caption uppercase tracking-wide text-muted">
                        Tìm nhà
                      </p>
                    </div>
                  </>
                )}
                <Link
                  href={href}
                  aria-label={label}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative flex min-h-8 shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs whitespace-nowrap transition-colors sm:min-h-9 sm:px-3.5 sm:text-[13px] lg:min-h-11 lg:shrink lg:gap-2.5 lg:rounded-lg lg:px-3 lg:text-left lg:text-sm lg:whitespace-normal ${isActive ? 'bg-navy font-semibold text-white lg:bg-info-soft lg:text-navy lg:ring-1 lg:ring-inset lg:ring-navy/10' : 'bg-surface/65 text-muted hover:bg-surface hover:text-navy lg:bg-transparent'}`}
                >
                  <Icon size={15} className="shrink-0 sm:size-4 lg:size-[18px]" />
                  <span className="lg:hidden">{mobileLabel}</span>
                  <span className="hidden lg:inline">{label}</span>
                  {href === contactMessagesHref() && unreadCount > 0 && (
                    <span className="rounded-full bg-error-soft px-1.5 py-0.5 text-[11px] leading-none font-semibold tabular-nums text-error lg:ml-auto lg:rounded-md lg:bg-surface lg:px-2 lg:text-caption lg:font-normal lg:text-navy">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                  {href === '/saved' && (
                    <span className="rounded-full bg-surface px-1.5 py-0.5 text-[11px] leading-none tabular-nums text-navy lg:ml-auto lg:rounded-md lg:px-2 lg:text-caption">
                      <SavedRoomCount />
                    </span>
                  )}
                </Link>
              </Fragment>
            );
          })}
        </nav>
        <div className="hidden border-t border-border px-3 pt-4 pb-5 lg:mt-4 lg:block">
          <div className="rounded-xl border border-border p-3.5">
            <p className="text-sm font-medium text-navy">Cần hỗ trợ?</p>
            <p className="mt-1 text-label text-muted">Hướng dẫn xem nhà và điều kiện thuê.</p>
            <a
              href={`tel:${SUPPORT_PHONE}`}
              className="mt-3 inline-block font-semibold tabular-nums text-navy hover:underline"
            >
              {SUPPORT_PHONE_LABEL}
            </a>
            <p className="text-caption text-muted">8:00–18:00 hằng ngày</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
