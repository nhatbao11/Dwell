'use client';

import { LANDLORD_PLANS_ENABLED } from '@/config/features';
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
  Flag,
} from '@/components/ui/icons';
import { AccountMenu } from '@/components/layout/AccountMenu';
import { PostListingLink } from '@/components/session/PostListingLink';
import { Footer } from '@/components/layout/Footer';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { useLandlord } from './LandlordProvider';
import { useEffect, useRef, type ReactNode } from 'react';
const primaryNavigation = [
  { href: '/landlord', label: 'Tổng quan', icon: LayoutDashboard },
  { href: '/landlord/listings', label: 'Tin đăng', icon: ClipboardList },
  { href: '/landlord/messages', label: 'Tin nhắn liên hệ', icon: MessageSquare },
  { href: '/landlord/feedback', label: 'Gửi phản hồi', icon: Flag },
  { href: '/landlord/settings', label: 'Cài đặt tài khoản', icon: Settings },
];
const accountNavigation = [
  { href: '/landlord/plans', label: 'Gói tin đang dùng', icon: Gift, meta: 'Miễn phí' },
  { href: '/landlord/guide', label: 'Hướng dẫn đăng tin', icon: BookOpen },
].filter((item) => LANDLORD_PLANS_ENABLED || item.href !== '/landlord/plans');
export function LandlordShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { threads } = useLandlord();
  const unread = threads.reduce(
    (total, thread) => total + (thread.unread ? (thread.unreadCount ?? 1) : 0),
    0,
  );
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    navRef.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' });
  }, [path]);

  return (
    <div className="has-mobile-bottom-nav flex min-h-dvh flex-col bg-surface">
      <header className="sticky top-0 z-40 bg-navy text-white">
        <div className="page-container flex h-[52px] max-w-[1352px] items-center justify-between gap-2.5 sm:h-16 lg:h-[68px]">
          <div className="flex min-w-0 items-center gap-4 sm:gap-6">
            <Link
              href="/"
              aria-label="DWELL — Trang chủ"
              className="flex h-full shrink-0 items-center"
            >
              <Image
                src="/brand/logo-reverse.png"
                alt="DWELL"
                width={88}
                height={40}
                className="block h-7 w-auto -translate-y-0.5 sm:h-8 lg:h-9 lg:-translate-y-1"
                priority
              />
            </Link>
            <span className="border-l border-white/20 pl-3 text-xs text-white/75 sm:pl-6 sm:text-sm">
              Khu vực chủ nhà
            </span>
          </div>
          <div className="flex items-center gap-2">
            <AccountMenu />
            <PostListingLink className="hidden min-h-10 items-center gap-1.5 rounded-lg bg-gold px-3 text-[13.5px] font-semibold text-navy transition-colors hover:bg-[#f1bf1c] sm:flex sm:min-h-11 sm:gap-2 sm:px-4 sm:text-sm">
              <Plus size={17} className="shrink-0" />
              <span>Đăng tin cho thuê</span>
            </PostListingLink>
          </div>
        </div>
      </header>
      <div className="flex flex-1 flex-col bg-surface">
        <div className="mx-auto grid w-full max-w-[1352px] flex-1 lg:grid-cols-[232px_minmax(0,1fr)]">
          <aside className="hidden min-w-0 border-r border-border bg-white lg:block">
            <div className="lg:sticky lg:top-[68px]">
              <nav
                ref={navRef}
                aria-label="Điều hướng chủ nhà"
                className="quick-areas flex items-center gap-1 overflow-x-auto px-2.5 py-1.5 sm:gap-1.5 sm:px-3 sm:py-2 lg:flex-col lg:items-stretch lg:gap-1 lg:overflow-visible lg:px-3 lg:pt-7 lg:pb-4 sm:lg:pt-8"
              >
                {primaryNavigation.map(({ href, label, icon: Icon }) => {
                  const isActive =
                    href === '/landlord'
                      ? path === '/landlord'
                      : path === href || path.startsWith(`${href}/`);
                  return (
                    <Link
                      key={href}
                      href={href}
                      aria-current={isActive ? 'page' : undefined}
                      className={`flex min-h-8 shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs whitespace-nowrap transition-colors sm:min-h-9 sm:px-3.5 sm:text-[13px] lg:min-h-11 lg:shrink lg:gap-2.5 lg:rounded-lg lg:px-3 lg:text-left lg:text-sm lg:whitespace-normal ${isActive ? 'bg-navy font-semibold text-white shadow-xs lg:bg-info-soft lg:text-navy lg:shadow-none lg:ring-1 lg:ring-inset lg:ring-navy/10' : 'bg-surface/80 text-muted hover:bg-surface hover:text-navy lg:bg-transparent'}`}
                    >
                      <Icon size={15} className="shrink-0 sm:size-4 lg:size-[18px]" />
                      <span>{label}</span>
                      {href === '/landlord/messages' && unread > 0 && (
                        <span className="rounded-full bg-error px-1.5 py-0.5 text-[11px] leading-none font-semibold text-white lg:ml-auto lg:rounded lg:bg-error-soft lg:text-caption lg:text-error">
                          {unread > 9 ? '9+' : unread}
                        </span>
                      )}
                    </Link>
                  );
                })}
                <span
                  aria-hidden="true"
                  className="mx-0.5 h-5 shrink-0 border-l border-border lg:hidden"
                />
                <div className="hidden border-t border-border pt-4 lg:mt-4 lg:block">
                  <p className="px-3 pb-2 text-caption uppercase tracking-wide text-muted">
                    Tài khoản
                  </p>
                </div>
                {accountNavigation.map(({ href, label, icon: Icon, meta }) => {
                  const isActive = path === href || path.startsWith(`${href}/`);
                  return (
                    <Link
                      key={href}
                      href={href}
                      aria-current={isActive ? 'page' : undefined}
                      className={`flex min-h-8 shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs whitespace-nowrap transition-colors sm:min-h-9 sm:px-3.5 sm:text-[13px] lg:min-h-11 lg:shrink lg:gap-2.5 lg:rounded-lg lg:px-3 lg:text-left lg:text-sm lg:whitespace-normal ${isActive ? 'bg-navy font-semibold text-white shadow-xs lg:bg-info-soft lg:text-navy lg:shadow-none lg:ring-1 lg:ring-inset lg:ring-navy/10' : 'bg-surface/80 text-muted hover:bg-surface hover:text-navy lg:bg-transparent'}`}
                    >
                      <Icon size={15} className="shrink-0 sm:size-4 lg:size-[18px]" />
                      <span className="flex items-center gap-1.5 lg:flex-col lg:items-start lg:gap-0">
                        <span>{label}</span>
                        {meta && (
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] leading-none font-normal lg:mt-0.5 lg:bg-transparent lg:p-0 ${isActive ? 'bg-white/20 text-white lg:text-muted' : 'bg-white text-muted'}`}
                          >
                            {meta}
                          </span>
                        )}
                      </span>
                    </Link>
                  );
                })}
              </nav>
              <div className="hidden border-t border-border px-3 pt-4 pb-5 lg:mt-4 lg:block">
                <div className="rounded-xl border border-border p-3.5">
                  <p className="text-sm font-medium text-navy">Cần hỗ trợ?</p>
                  <p className="mt-1 text-label text-muted">
                    Hướng dẫn nhập chi phí và điều kiện thuê.
                  </p>
                  <Link
                    href="/landlord/guide"
                    className="text-link mt-3 text-sm font-medium text-navy"
                  >
                    Xem hướng dẫn →
                  </Link>
                </div>
              </div>
            </div>
          </aside>
          <main
            id="noi-dung"
            className="tenant-workspace flex min-w-0 flex-col px-4 py-5 sm:px-6 sm:py-7 lg:px-8 lg:py-8"
          >
            {children}
          </main>
        </div>
      </div>
      <Footer variant="compact" wide />
      <MobileBottomNav unreadCount={unread} />
    </div>
  );
}
