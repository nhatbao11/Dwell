'use client';
import { useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { UserRole } from '@dwell/types';
import {
  ChevronDown,
  LayoutDashboard,
  Settings,
  Bookmark,
  ArrowRightLeft,
  LogOut,
} from '@/components/ui/icons';
import { useDemoSession, endDemoSession, initials, roleHome } from '@/lib/demo-session';
import { RoleLink } from '@/components/session/RoleLink';
export function AccountMenu() {
  const ref = useRef<HTMLDetailsElement>(null);
  const { session } = useDemoSession();
  const router = useRouter();
  if (!session) return null;
  const owner = session.role === UserRole.LANDLORD;
  const close = () => {
    if (ref.current) ref.current.open = false;
  };
  return (
    <details
      ref={ref}
      className="mobile-navigation relative"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          close();
          ref.current?.querySelector('summary')?.focus();
        }
      }}
    >
      <summary
        aria-label={`Tài khoản: ${session.name}`}
        className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-1 hover:bg-white/10 sm:px-2"
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gold text-sm font-semibold text-navy">
          {initials(session.name)}
        </span>
        <span className="hidden text-sm sm:inline">{session.name}</span>
        <ChevronDown size={14} className="hidden text-white/65 sm:block" />
      </summary>
      <nav
        aria-label="Menu tài khoản"
        className="fixed top-[76px] right-4 z-40 w-64 rounded-xl border border-border bg-white p-2 text-navy shadow-xl sm:absolute sm:top-full sm:right-0 sm:mt-2"
      >
        <p className="border-b border-border px-3 py-2 text-caption text-muted">
          Phiên mẫu · {owner ? 'Chủ nhà' : 'Người thuê'}
        </p>
        {[
          { href: '/dashboard', label: 'Tổng quan', icon: LayoutDashboard },
          {
            href: `${roleHome(session.role)}/settings`,
            label: 'Cài đặt tài khoản',
            icon: Settings,
          },
        ].map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            onClick={close}
            className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm hover:bg-surface"
          >
            <Icon size={16} />
            {label}
          </Link>
        ))}
        <RoleLink
          role={UserRole.TENANT}
          href="/saved"
          onNavigate={close}
          className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm hover:bg-surface"
        >
          <Bookmark size={16} />
          Đã lưu
        </RoleLink>
        <RoleLink
          role={owner ? UserRole.TENANT : UserRole.LANDLORD}
          href={owner ? '/account' : '/landlord'}
          onNavigate={close}
          className="flex min-h-11 items-center gap-2 rounded-lg border-t border-border px-3 text-sm hover:bg-surface"
        >
          <ArrowRightLeft size={16} />
          {owner ? 'Chuyển sang tìm nhà' : 'Chuyển sang cho thuê'}
        </RoleLink>
        <RoleLink
          role={UserRole.TENANT}
          href="/account/search"
          onNavigate={close}
          className="flex min-h-11 items-center rounded-lg px-3 text-sm hover:bg-surface"
        >
          Tìm gần công ty
        </RoleLink>
        <Link
          href={`${roleHome(session.role)}/feedback`}
          onClick={close}
          className="flex min-h-11 items-center rounded-lg px-3 text-sm hover:bg-surface"
        >
          Gửi phản hồi
        </Link>
        <Link
          href="/explore"
          onClick={close}
          className="flex min-h-11 items-center rounded-lg px-3 text-sm hover:bg-surface"
        >
          Tất cả chức năng
        </Link>
        <button
          type="button"
          onClick={() => {
            close();
            endDemoSession();
            router.replace('/');
          }}
          className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm text-error hover:bg-surface"
        >
          <LogOut size={16} />
          Đăng xuất
        </button>
      </nav>
    </details>
  );
}
