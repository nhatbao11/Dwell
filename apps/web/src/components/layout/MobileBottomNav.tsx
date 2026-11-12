'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { UserRole } from '@dwell/types';
import {
  Bookmark,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  ClipboardList,
  CreditCard,
  FileText,
  Flag,
  Gift,
  Home,
  LayoutDashboard,
  MessageCircle,
  MessageSquare,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from '@/components/ui/icons';
import { accessRequest, useSession } from '@/lib/auth-session';
import { RoleLink } from '@/components/session/RoleLink';

function useUnreadConversationsCount(overrideCount?: number, enabled = true) {
  const { session } = useSession();
  const [fetchedUnread, setFetchedUnread] = useState(0);

  useEffect(() => {
    if (!enabled || typeof overrideCount === 'number' || !session?.id) return;
    if (typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches) return;
    let active = true;
    const readKey = `dwell:messages:read-ids:${session.id}`;
    const check = () => {
      void accessRequest<{ items?: { id?: string; unreadCount?: number }[] }>(
        '/conversations?limit=50',
        'GET',
        undefined,
        { resource: 'communications' },
      )
        .then((payload) => {
          if (!active) return;
          const items = Array.isArray(payload?.data?.items) ? payload.data.items : [];
          let readSet = new Set<string>();
          try {
            const raw = localStorage.getItem(readKey);
            if (raw) {
              const parsed = JSON.parse(raw);
              if (Array.isArray(parsed)) readSet = new Set(parsed);
            }
          } catch {
            // ignore storage errors
          }
          const count = items.filter(
            (item) => (item.unreadCount ?? 0) > 0 && item.id && !readSet.has(item.id),
          ).length;
          setFetchedUnread(count);
        })
        .catch(() => undefined);
    };
    check();
    window.addEventListener('dwell:messages:read', check);
    return () => {
      active = false;
      window.removeEventListener('dwell:messages:read', check);
    };
  }, [enabled, overrideCount, session?.id]);

  return typeof overrideCount === 'number' ? overrideCount : session?.id ? fetchedUnread : 0;
}

interface NavTab {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
  isActive: (pathname: string) => boolean;
  center?: boolean;
  role?: UserRole;
  badge?: 'saved' | 'unread';
  onOpenSheet?: () => void;
}

const ADMIN_ALL_LINKS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: '/admin/users', label: 'Quản lý người dùng', icon: Users },
  { href: '/admin/moderation', label: 'Kiểm duyệt tin đăng', icon: ShieldCheck },
  { href: '/admin/appointments', label: 'Danh sách lịch hẹn', icon: CalendarDays },
  { href: '/admin/services', label: 'Gói dịch vụ', icon: BriefcaseBusiness },
  { href: '/admin/finance', label: 'Báo cáo tài chính', icon: Wallet },
  { href: '/admin/payments', label: 'Quản lý thanh toán', icon: CreditCard },
  { href: '/admin/invoices', label: 'Xuất hóa đơn', icon: FileText },
  { href: '/admin/feedback', label: 'Phản hồi người dùng', icon: MessageSquare },
  { href: '/admin/collaborators', label: 'Cộng tác viên', icon: Users },
  { href: '/admin/settings', label: 'Cài đặt tài khoản', icon: Settings },
  { href: '/', label: 'Về trang chủ Dwell', icon: Home },
];

const LANDLORD_ACCOUNT_LINKS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: '/landlord', label: 'Tổng quan', icon: LayoutDashboard },
  { href: '/landlord/plans', label: 'Mua gói & thanh toán', icon: Gift },
  { href: '/landlord/guide', label: 'Hướng dẫn đăng tin', icon: BookOpen },
  { href: '/landlord/feedback', label: 'Gửi phản hồi', icon: Flag },
  { href: '/landlord/settings', label: 'Cài đặt tài khoản', icon: Settings },
];

const TENANT_ACCOUNT_LINKS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: '/account', label: 'Tổng quan', icon: LayoutDashboard },
  { href: '/account/viewings', label: 'Lịch xem phòng', icon: CalendarDays },
  { href: '/account/feedback', label: 'Gửi phản hồi', icon: Flag },
  { href: '/account/settings', label: 'Cài đặt tài khoản', icon: Settings },
];

function MobileBottomNavInner({ unreadCount: overrideUnread }: { unreadCount?: number }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { session } = useSession();
  const [sheetOpen, setSheetOpen] = useState(false);

  // Hide on pages that own their own dedicated sticky bottom action bar or fullscreen flow
  const isRoomDetail = pathname.startsWith('/rooms/');
  const isWizard = pathname.startsWith('/landlord/listings/new');
  const isAuthPage =
    pathname === '/login' ||
    pathname === '/register' ||
    pathname === '/forgot-password' ||
    pathname === '/reset-password';
  const isFullscreenChat =
    (pathname === '/account/messages' || pathname === '/landlord/messages') &&
    searchParams.has('conversation');

  const isVisible = !(isRoomDetail || isWizard || isAuthPage || isFullscreenChat);
  const unreadCount = useUnreadConversationsCount(overrideUnread, isVisible);

  useEffect(() => {
    if (!sheetOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [sheetOpen]);

  if (!isVisible) {
    return null;
  }

  const activeRole = pathname.startsWith('/admin')
    ? UserRole.ADMIN
    : pathname.startsWith('/landlord')
      ? UserRole.LANDLORD
      : pathname.startsWith('/account')
        ? UserRole.TENANT
        : session?.role;

  let tabs: NavTab[];

  if (activeRole === UserRole.ADMIN) {
    tabs = [
      {
        key: 'users',
        label: 'Người dùng',
        href: '/admin/users',
        icon: Users,
        isActive: (p) => p.startsWith('/admin/users'),
      },
      {
        key: 'moderation',
        label: 'Kiểm duyệt',
        href: '/admin/moderation',
        icon: ShieldCheck,
        isActive: (p) => p.startsWith('/admin/moderation'),
      },
      {
        key: 'appointments',
        label: 'Lịch hẹn',
        href: '/admin/appointments',
        icon: CalendarDays,
        center: true,
        isActive: (p) => p.startsWith('/admin/appointments'),
      },
      {
        key: 'finance',
        label: 'Tài chính',
        href: '/admin/finance',
        icon: Wallet,
        isActive: (p) =>
          p.startsWith('/admin/finance') ||
          p.startsWith('/admin/payments') ||
          p.startsWith('/admin/invoices'),
      },
      {
        key: 'more',
        label: 'Danh mục',
        href: '#admin-menu',
        icon: LayoutDashboard,
        isActive: (p) =>
          sheetOpen ||
          p.startsWith('/admin/services') ||
          p.startsWith('/admin/feedback') ||
          p.startsWith('/admin/collaborators') ||
          p.startsWith('/admin/settings'),
        onOpenSheet: () => setSheetOpen((prev) => !prev),
      },
    ];
  } else if (activeRole === UserRole.LANDLORD) {
    // Exact Nhà Tốt landlord flow: Trang chủ | Quản lý tin | (+) Đăng tin | Liên hệ | Tài khoản
    tabs = [
      {
        key: 'home',
        label: 'Trang chủ',
        href: '/',
        icon: Home,
        isActive: (p) => p === '/',
      },
      {
        key: 'listings',
        label: 'Quản lý tin',
        href: '/landlord/listings',
        icon: ClipboardList,
        role: UserRole.LANDLORD,
        isActive: (p) => p.startsWith('/landlord/listings'),
      },
      {
        key: 'post',
        label: 'Đăng tin',
        href: '/landlord/listings/new',
        icon: Plus,
        center: true,
        role: UserRole.LANDLORD,
        isActive: (p) => p.startsWith('/landlord/listings/new'),
      },
      {
        key: 'messages',
        label: 'Liên hệ',
        href: '/landlord/messages',
        icon: MessageCircle,
        role: UserRole.LANDLORD,
        badge: 'unread',
        isActive: (p) => p.startsWith('/landlord/messages'),
      },
      {
        key: 'account',
        label: 'Tài khoản',
        href: '#landlord-menu',
        icon: UserRound,
        role: UserRole.LANDLORD,
        isActive: (p) =>
          sheetOpen ||
          p === '/landlord' ||
          p.startsWith('/landlord/plans') ||
          p.startsWith('/landlord/guide') ||
          p.startsWith('/landlord/feedback') ||
          p.startsWith('/landlord/settings'),
        onOpenSheet: () => setSheetOpen((prev) => !prev),
      },
    ];
  } else if (activeRole === UserRole.TENANT) {
    // Tenant flow: Trang chủ | Đã lưu | (🔍) Tìm phòng | Liên hệ | Tài khoản
    tabs = [
      {
        key: 'home',
        label: 'Trang chủ',
        href: '/',
        icon: Home,
        isActive: (p) => p === '/',
      },
      {
        key: 'saved',
        label: 'Đã lưu',
        href: '/saved',
        icon: Bookmark,
        badge: 'saved',
        isActive: (p) => p === '/saved' || p.startsWith('/saved/'),
      },
      {
        key: 'search',
        label: 'Tìm phòng',
        href: '/search',
        icon: Search,
        center: true,
        isActive: (p) => p === '/search' || p.startsWith('/search/') || p === '/account/search',
      },
      {
        key: 'messages',
        label: 'Liên hệ',
        href: '/account/messages',
        icon: MessageCircle,
        role: UserRole.TENANT,
        badge: 'unread',
        isActive: (p) => p.startsWith('/account/messages'),
      },
      {
        key: 'account',
        label: 'Tài khoản',
        href: '#tenant-menu',
        icon: UserRound,
        role: UserRole.TENANT,
        isActive: (p) =>
          sheetOpen ||
          p === '/account' ||
          p.startsWith('/account/viewings') ||
          p.startsWith('/account/feedback') ||
          p.startsWith('/account/settings'),
        onOpenSheet: () => setSheetOpen((prev) => !prev),
      },
    ];
  } else {
    // Guest flow (Nhà Tốt style): Trang chủ | Tìm phòng | (+) Đăng tin | Đã lưu | Tài khoản
    tabs = [
      {
        key: 'home',
        label: 'Trang chủ',
        href: '/',
        icon: Home,
        isActive: (p) => p === '/',
      },
      {
        key: 'search',
        label: 'Tìm phòng',
        href: '/search',
        icon: Search,
        isActive: (p) => p === '/search' || p.startsWith('/search/'),
      },
      {
        key: 'post',
        label: 'Đăng tin',
        href: '/landlord/listings/new',
        icon: Plus,
        center: true,
        role: UserRole.LANDLORD,
        isActive: (p) => p.startsWith('/landlord/listings/new'),
      },
      {
        key: 'saved',
        label: 'Đã lưu',
        href: '/saved',
        icon: Bookmark,
        badge: 'saved',
        isActive: (p) => p === '/saved',
      },
      {
        key: 'login',
        label: session ? 'Tài khoản' : 'Đăng nhập',
        href: session ? '/settings' : '/login',
        icon: UserRound,
        isActive: (p) => p === '/login' || p === '/settings',
      },
    ];
  }

  return (
    <>
      <nav
        aria-label="Điều hướng nhanh dưới cùng"
        className="fixed inset-x-0 bottom-0 z-35 border-t border-border/90 bg-white/98 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(16,33,64,0.08)] backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid h-[58px] max-w-lg grid-cols-5 items-center px-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = tab.isActive(pathname);

            if (tab.center) {
              const centerContent = (
                <>
                  <span className="-mt-5 flex size-11 items-center justify-center rounded-full bg-gold text-navy shadow-[0_4px_14px_rgba(253,203,39,0.55)] ring-4 ring-white transition-transform active:scale-95">
                    <Icon size={22} strokeWidth={2.4} />
                  </span>
                  <span className="mt-0.5 rounded-full bg-gold px-2 py-[1px] text-[10.5px] leading-tight font-bold text-navy">
                    {tab.label}
                  </span>
                </>
              );

              return tab.role ? (
                <RoleLink
                  key={tab.key}
                  role={tab.role}
                  href={tab.href}
                  aria-current={active ? 'page' : undefined}
                  className="flex h-full flex-col items-center justify-center"
                >
                  {centerContent}
                </RoleLink>
              ) : (
                <Link
                  key={tab.key}
                  href={tab.href}
                  aria-current={active ? 'page' : undefined}
                  className="flex h-full flex-col items-center justify-center"
                >
                  {centerContent}
                </Link>
              );
            }

            const itemContent = (
              <>
                <span className="relative flex h-6 w-8 items-center justify-center">
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-1 inset-y-0 rounded-full bg-gold/30"
                    />
                  )}
                  <Icon
                    size={20}
                    strokeWidth={active ? 2.25 : 1.85}
                    className={`relative ${active ? 'text-navy' : 'text-[#667085]'}`}
                  />
                  {tab.badge === 'unread' && unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-error px-1 text-[10px] leading-none font-bold text-white tabular-nums">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </span>
                <span
                  className={`mt-0.5 max-w-full truncate px-0.5 text-[10.5px] leading-tight ${
                    active ? 'font-bold text-navy' : 'font-medium text-[#667085]'
                  }`}
                >
                  {tab.label}
                </span>
              </>
            );

            if (tab.onOpenSheet) {
              return (
                <button
                  key={tab.key}
                  type="button"
                  aria-expanded={sheetOpen}
                  onClick={tab.onOpenSheet}
                  className="flex h-full flex-col items-center justify-center"
                >
                  {itemContent}
                </button>
              );
            }

            return tab.role ? (
              <RoleLink
                key={tab.key}
                role={tab.role}
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                onNavigate={() => setSheetOpen(false)}
                className="flex h-full flex-col items-center justify-center"
              >
                {itemContent}
              </RoleLink>
            ) : (
              <Link
                key={tab.key}
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                onClick={() => setSheetOpen(false)}
                className="flex h-full flex-col items-center justify-center"
              >
                {itemContent}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Role Module / Account Drawer when tapping "Danh mục" (Admin) or "Tài khoản" (Landlord / Tenant) */}
      {(activeRole === UserRole.ADMIN ||
        activeRole === UserRole.LANDLORD ||
        activeRole === UserRole.TENANT) && (
        <div
          aria-hidden={!sheetOpen}
          className={`fixed inset-0 z-[9980] transition-[visibility] duration-300 lg:hidden ${
            sheetOpen ? 'visible pointer-events-auto' : 'invisible pointer-events-none'
          }`}
        >
          <div
            aria-hidden="true"
            onClick={() => setSheetOpen(false)}
            className={`absolute inset-0 bg-navy/48 backdrop-blur-[2px] transition-opacity duration-280 ease-[cubic-bezier(0.32,0.72,0,1)] ${
              sheetOpen ? 'opacity-100' : 'opacity-0'
            }`}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={
              activeRole === UserRole.ADMIN
                ? 'Danh mục quản trị'
                : activeRole === UserRole.LANDLORD
                  ? 'Danh mục tài khoản chủ nhà'
                  : 'Danh mục tài khoản người thuê'
            }
            className={`absolute inset-x-0 bottom-0 max-h-[84dvh] overflow-y-auto overscroll-contain rounded-t-2xl bg-white p-4 pt-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_-14px_42px_rgba(14,33,64,0.26)] will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
              sheetOpen ? 'translate-y-0' : 'translate-y-full'
            }`}
          >
            <div aria-hidden="true" className="mx-auto mb-2 h-1 w-9 rounded-full bg-[#D4DAE3]" />
            <div className="mb-3 flex items-center justify-between border-b border-border pb-2.5">
              <p className="text-sm font-semibold text-navy">
                {activeRole === UserRole.ADMIN
                  ? 'Tất cả phân hệ Quản trị'
                  : activeRole === UserRole.LANDLORD
                    ? 'Tài khoản chủ nhà'
                    : 'Tài khoản người thuê'}
              </p>
              <button
                type="button"
                aria-label="Đóng danh mục"
                onClick={() => setSheetOpen(false)}
                className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-surface"
              >
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(activeRole === UserRole.ADMIN
                ? ADMIN_ALL_LINKS
                : activeRole === UserRole.LANDLORD
                  ? LANDLORD_ACCOUNT_LINKS
                  : TENANT_ACCOUNT_LINKS
              ).map(({ href, label, icon: ItemIcon }) => {
                const isExactOnly = href === '/' || href === '/landlord' || href === '/account';
                const isCurrent = isExactOnly
                  ? pathname === href
                  : pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setSheetOpen(false)}
                    className={`flex min-h-11 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors ${
                      isCurrent
                        ? 'border-navy/30 bg-info-soft font-semibold text-navy'
                        : 'border-border bg-white text-ink hover:bg-surface'
                    }`}
                  >
                    <ItemIcon size={16} className="shrink-0 text-navy" />
                    <span className="truncate">{label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function MobileBottomNav({ unreadCount }: { unreadCount?: number } = {}) {
  return (
    <Suspense fallback={null}>
      <MobileBottomNavInner unreadCount={unreadCount} />
    </Suspense>
  );
}
