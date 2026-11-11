'use client';
import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRightLeft, RefreshCw } from '@/components/ui/icons';
import { WORKSPACE_LABELS } from '@/lib/auth-navigation';
import {
  useSession,
  switchRole,
  isSigningOut,
  refreshSession,
  sessionHome,
  type WorkspaceRole,
} from '@/lib/auth-session';

/** UI gate only; protected backend endpoints enforce their own guards. */
export function RequireSession({ role, children }: { role?: WorkspaceRole; children: ReactNode }) {
  const { session, ready, error } = useSession();
  const router = useRouter();
  useEffect(() => {
    if (ready && !session && !error && !isSigningOut())
      router.replace(
        `/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}${role ? `&role=${role}` : ''}`,
      );
  }, [ready, session, error, router, role]);
  if (error)
    return (
      <main id="noi-dung" className="page-container py-12">
        <p role="alert" className="text-error">
          {error}
        </p>
        <button
          type="button"
          className="button-outline mt-4 inline-flex size-10 items-center justify-center !p-0"
          aria-label="Tải lại"
          title="Tải lại"
          onClick={() => void refreshSession()}
        >
          <RefreshCw size={16} />
        </button>
      </main>
    );
  if (!ready || !session)
    return (
      <main id="noi-dung" className="page-container py-12 text-muted">
        Đang kiểm tra phiên đăng nhập…
      </main>
    );
  if (role && !session.roles.includes(role))
    return (
      <main
        id="noi-dung"
        className="flex min-h-dvh items-center justify-center bg-surface px-4 py-10"
      >
        <div className="w-full max-w-md rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
          <h1 className="section-title">Bạn chưa có quyền truy cập khu vực này</h1>
          <p className="mt-2 text-muted">Tài khoản của bạn chưa được cấp vai trò cần thiết.</p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <Link href={sessionHome(session)} className="button-solid w-full sm:w-auto">
              Về khu vực của tôi
            </Link>
            <Link href="/" className="button-outline w-full sm:w-auto">
              Trang chủ
            </Link>
          </div>
        </div>
      </main>
    );
  if (role && session.role !== role)
    return (
      <main
        id="noi-dung"
        className="flex min-h-dvh items-center justify-center bg-surface px-4 py-10"
      >
        <div className="w-full max-w-md rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-info-soft text-navy">
            <ArrowRightLeft size={18} />
          </span>
          <h1 className="section-title mt-3">Chuyển không gian sử dụng</h1>
          <p className="mt-2 text-muted">
            Tài khoản của bạn có quyền truy cập{' '}
            <strong className="font-semibold text-navy">
              {WORKSPACE_LABELS[role] || 'khu vực này'}
            </strong>
            . Bạn có muốn chuyển sang không gian này?
          </p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              className="button-solid w-full sm:w-auto"
              onClick={() => switchRole(role)}
            >
              Tiếp tục
            </button>
            <Link href={sessionHome(session)} className="button-outline w-full sm:w-auto">
              Quay lại
            </Link>
          </div>
        </div>
      </main>
    );
  return <>{children}</>;
}
