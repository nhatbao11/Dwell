'use client';
import { useEffect, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { UserRole } from '@dwell/types';
import {
  useDemoSession,
  switchDemoRole,
  isDemoSigningOut,
  type DemoRole,
} from '@/lib/demo-session';
export function RequireDemoSession({ role, children }: { role?: DemoRole; children: ReactNode }) {
  const { session, ready } = useDemoSession();
  const path = usePathname();
  const router = useRouter();
  const sessionId = session?.id;
  useEffect(() => {
    if (
      ready &&
      !sessionId &&
      !isDemoSigningOut() &&
      (path === '/saved' ||
        path === '/account' ||
        path.startsWith('/account/') ||
        path === '/landlord' ||
        path.startsWith('/landlord/'))
    )
      router.replace(
        `/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}${role ? `&role=${role}` : ''}`,
      );
  }, [ready, sessionId, path, router, role]);
  if (!ready || !session)
    return (
      <main id="noi-dung" className="page-container py-12">
        <p className="text-muted">Đang mở phiên trải nghiệm…</p>
      </main>
    );
  if (role && session.role !== role)
    return (
      <main id="noi-dung" className="page-container py-12">
        <h1 className="section-title">Chuyển không gian sử dụng</h1>
        <p className="mt-3 text-body text-muted">
          Bạn đang dùng vai trò {session.role === UserRole.TENANT ? 'người thuê' : 'chủ nhà'}. Trang
          này dành cho {role === UserRole.TENANT ? 'người thuê' : 'chủ nhà'} trên cùng tài khoản.
        </p>
        <button type="button" className="button-solid mt-6" onClick={() => switchDemoRole(role)}>
          Chuyển sang {role === UserRole.TENANT ? 'tìm nhà' : 'quản lý cho thuê'}
        </button>
      </main>
    );
  return <>{children}</>;
}
