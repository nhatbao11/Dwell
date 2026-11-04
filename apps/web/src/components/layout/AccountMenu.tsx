'use client';
import { useEffect, useRef, useState } from 'react';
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
import { useSession, logout, initials, roleHome } from '@/lib/auth-session';
import { useToast } from '@/components/providers/ToastProvider';
import { ROLE_PRIORITY, WORKSPACE_LABELS } from '@/lib/auth-navigation';
import { RoleLink } from '@/components/session/RoleLink';
export function AccountMenu() {
  const { notify } = useToast();
  const [pending, setPending] = useState(false);
  const ref = useRef<HTMLDetailsElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !ref.current?.contains(event.target) && ref.current)
        ref.current.open = false;
    }
    document.addEventListener('pointerdown', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      if (closeTimer.current) clearTimeout(closeTimer.current);
    };
  }, []);
  const { session } = useSession();
  const router = useRouter();
  if (!session) return null;
  const owner = session.role === UserRole.LANDLORD;
  const roleLabel =
    session.role === UserRole.ADMIN
      ? 'Quản trị viên'
      : session.role === UserRole.COLLABORATOR
        ? 'Cộng tác viên'
        : owner
          ? 'Chủ nhà'
          : 'Người thuê';
  const settings =
    session.role === UserRole.ADMIN ? '/admin/users' : `${roleHome(session.role)}/settings`;
  const feedback =
    session.role === UserRole.ADMIN
      ? '/admin/feedback'
      : session.role === UserRole.COLLABORATOR
        ? null
        : `${roleHome(session.role)}/feedback`;

  const close = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    if (ref.current) ref.current.open = false;
  };
  return (
    <details
      ref={ref}
      className="mobile-navigation relative"
      onPointerEnter={(event) => {
        if (event.pointerType !== 'mouse') return;
        if (closeTimer.current) clearTimeout(closeTimer.current);
        if (ref.current) ref.current.open = true;
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== 'mouse') return;
        closeTimer.current = setTimeout(() => {
          const menu = ref.current;
          if (menu && !menu.contains(document.activeElement)) menu.open = false;
        }, 150);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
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
        <span className="hidden max-w-32 truncate text-sm sm:inline lg:max-w-44">
          {session.name}
        </span>
        <ChevronDown size={14} className="hidden text-white/65 sm:block" />
      </summary>
      <nav
        aria-label="Menu tài khoản"
        className="fixed top-[76px] right-4 z-40 w-64 rounded-xl border border-border bg-white p-2 text-navy shadow-xl sm:absolute sm:top-full sm:right-0 "
      >
        <p className="border-b border-border px-3 py-2 text-caption text-muted">
          Tài khoản · {roleLabel}
        </p>
        {[
          { href: '/dashboard', label: 'Tổng quan', icon: LayoutDashboard },
          {
            href: settings,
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
        {session.roles.includes(UserRole.TENANT) && (
          <RoleLink
            role={UserRole.TENANT}
            href="/saved"
            onNavigate={close}
            className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm hover:bg-surface"
          >
            <Bookmark size={16} />
            Đã lưu
          </RoleLink>
        )}
        {session.roles.length > 1 && (
          <div className="my-1 border-y border-border py-1">
            <p className="px-3 pt-2 pb-1 text-xs font-medium text-muted">Chuyển khu vực</p>
            {ROLE_PRIORITY.filter((role) => session.roles.includes(role)).map((role) => (
              <RoleLink
                key={role}
                role={role as UserRole}
                href={roleHome(role as UserRole)}
                onNavigate={close}
                className={`flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm hover:bg-surface ${session.role === role ? 'bg-info-soft font-medium text-info' : ''}`}
              >
                <ArrowRightLeft size={15} className="shrink-0" />
                <span className="flex-1">{WORKSPACE_LABELS[role]}</span>
                {session.role === role && <span className="text-[10px]">Đang dùng</span>}
              </RoleLink>
            ))}
          </div>
        )}
        {session.roles.includes(UserRole.TENANT) && (
          <RoleLink
            role={UserRole.TENANT}
            href="/account/search"
            onNavigate={close}
            className="flex min-h-11 items-center rounded-lg px-3 text-sm hover:bg-surface"
          >
            Tìm gần công ty
          </RoleLink>
        )}
        {feedback && (
          <Link
            href={feedback}
            onClick={close}
            className="flex min-h-11 items-center rounded-lg px-3 text-sm hover:bg-surface"
          >
            Gửi phản hồi
          </Link>
        )}
        <button
          type="button"
          disabled={pending}
          onClick={async () => {
            if (pending) return;
            setPending(true);
            try {
              await logout();
              notify({ id: 'auth-logout', tone: 'success', message: 'Đã đăng xuất tài khoản.' });
              close();
              router.replace('/');
              router.refresh();
            } catch (error) {
              notify({
                id: 'auth-logout',
                tone: 'error',
                message: error instanceof Error ? error.message : 'Không thể đăng xuất.',
              });
            } finally {
              setPending(false);
            }
          }}
          className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm text-error hover:bg-surface"
        >
          <LogOut size={16} />
          {pending ? 'Đang đăng xuất…' : 'Đăng xuất'}
        </button>
      </nav>
    </details>
  );
}
