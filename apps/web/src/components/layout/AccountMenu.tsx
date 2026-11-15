'use client';
import { getErrorMessage } from '@/lib/errors';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { UserRole } from '@dwell/types';
import {
  ChevronDown,
  LayoutDashboard,
  Settings,
  ArrowRightLeft,
  LogOut,
  MessageSquare,
} from '@/components/ui/icons';
import { useSession, logout, initials, roleHome, roleSettings } from '@/lib/auth-session';
import { useToast } from '@/components/providers/ToastProvider';
import { ROLE_PRIORITY, WORKSPACE_LABELS } from '@/lib/auth-navigation';
import { RoleLink } from '@/components/session/RoleLink';
export function AccountMenu() {
  const { notify } = useToast();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !ref.current?.contains(event.target)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const { session } = useSession();
  const router = useRouter();
  if (!session) return null;
  const activeRole = session.role;
  const roleLabel = !activeRole
    ? 'Tài khoản chung'
    : activeRole === UserRole.ADMIN
      ? 'Quản trị viên'
      : activeRole === UserRole.COLLABORATOR
        ? 'Cộng tác viên'
        : activeRole === UserRole.LANDLORD
          ? 'Chủ nhà'
          : 'Người thuê';
  const overview = activeRole
    ? {
        href: roleHome(activeRole),
        label:
          activeRole === UserRole.ADMIN
            ? 'Quản trị hệ thống'
            : activeRole === UserRole.COLLABORATOR
              ? 'Tổng quan công việc'
              : 'Tổng quan',
      }
    : { href: '/settings', label: 'Tài khoản của tôi' };
  const settings = roleSettings(activeRole);
  const feedback =
    activeRole === UserRole.ADMIN || activeRole === UserRole.COLLABORATOR || !activeRole
      ? null
      : { href: `${roleHome(activeRole)}/feedback`, label: 'Gửi phản hồi' };

  const close = () => {
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`Tài khoản: ${session.name}`}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-9 cursor-pointer items-center gap-2 rounded-lg px-1 transition-colors hover:bg-white/10 sm:min-h-11 sm:px-2"
      >
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-gold text-xs font-semibold text-navy sm:size-8 sm:text-sm">
          {initials(session.name)}
        </span>
        <span className="hidden max-w-32 truncate text-sm sm:inline lg:max-w-44">
          {session.name}
        </span>
        <ChevronDown
          size={14}
          className={`hidden text-white/65 transition-transform sm:block ${open ? 'rotate-180' : ''}`}
        />
      </button>
      <nav
        aria-label="Menu tài khoản"
        aria-hidden={!open}
        className={`absolute top-full right-0 z-[70] mt-2 max-h-[calc(100dvh-5rem)] w-72 max-w-[calc(100vw-2rem)] origin-top-right overflow-y-auto overscroll-contain rounded-xl border border-border bg-white p-2 text-navy shadow-xl transition-[transform,opacity,visibility] duration-150 ease-out sm:mt-1.5 sm:w-64 ${
          open
            ? 'visible pointer-events-auto translate-y-0 scale-100 opacity-100'
            : 'invisible pointer-events-none -translate-y-1 scale-95 opacity-0'
        }`}
      >
        <div className="border-b border-border px-3 py-2">
          <p className="truncate text-sm font-semibold text-navy">{session.name}</p>
          <p className="text-caption text-muted">{roleLabel}</p>
        </div>
        {[
          { ...overview, icon: LayoutDashboard },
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
        {session.roles.length > 1 && activeRole !== UserRole.ADMIN && (
          <div className="my-1 border-y border-border py-1">
            <p className="px-3 pt-1.5 pb-1 text-xs font-medium text-muted">Chuyển khu vực</p>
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
        {feedback && (
          <Link
            href={feedback.href}
            onClick={close}
            className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm hover:bg-surface"
          >
            <MessageSquare size={16} />
            {feedback.label}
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
              notify({ id: 'auth-logout', tone: 'success', message: 'Đã đăng xuất.' });
              close();
              router.replace('/');
              router.refresh();
            } catch (error) {
              notify({
                id: 'auth-logout',
                tone: 'error',
                message: getErrorMessage(error, 'Không đăng xuất được.'),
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
    </div>
  );
}
