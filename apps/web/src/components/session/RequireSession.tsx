'use client';
import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  useSession,
  switchRole,
  isSigningOut,
  refreshSession,
  roleHome,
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
        <button type="button" className="button-outline mt-4" onClick={() => void refreshSession()}>
          Thử lại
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
      <main id="noi-dung" className="page-container py-12">
        <h1 className="section-title">Bạn chưa có quyền truy cập khu vực này</h1>
        <p className="mt-3 text-muted">Tài khoản của bạn chưa được cấp vai trò cần thiết.</p>
        <Link href={roleHome(session.role)} className="button-outline mt-6">
          Về khu vực của tôi
        </Link>
      </main>
    );
  if (role && session.role !== role)
    return (
      <main id="noi-dung" className="page-container py-12">
        <h1 className="section-title">Chuyển không gian sử dụng</h1>
        <p className="mt-3 text-muted">Tài khoản của bạn có quyền sử dụng khu vực này.</p>
        <button type="button" className="button-solid mt-6" onClick={() => switchRole(role)}>
          Tiếp tục
        </button>
      </main>
    );
  return <>{children}</>;
}
