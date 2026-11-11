'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { UserRole } from '@dwell/types';
import { useSession, switchRole, type WorkspaceRole } from '@/lib/auth-session';
import { useToast } from '@/components/providers/ToastProvider';
import type { ReactNode } from 'react';

export function RoleLink({
  role,
  href,
  children,
  className,
  onNavigate,
}: {
  role: WorkspaceRole;
  href: string;
  children: ReactNode;
  className?: string;
  onNavigate?: () => void;
}) {
  const { session } = useSession();
  const { notify } = useToast();
  const router = useRouter();

  return (
    <Link
      href={href}
      className={className}
      onClick={(e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        onNavigate?.();
        if (!session) {
          router.push(`/login?next=${encodeURIComponent(href)}&role=${role}`);
          return;
        }
        if (!session.roles.includes(role)) {
          const targetRole = role === UserRole.LANDLORD ? UserRole.LANDLORD : UserRole.TENANT;
          const roleName = targetRole === UserRole.LANDLORD ? 'Chủ nhà' : 'Người thuê';
          notify({
            id: `role-register-${targetRole}`,
            tone: 'info',
            message: `Tài khoản hiện tại chưa có vai trò ${roleName}. Vui lòng đăng ký tài khoản ${roleName} để tiếp tục.`,
          });
          router.push(`/register?role=${targetRole}&next=${encodeURIComponent(href)}`);
          return;
        }
        if (!switchRole(role)) return;
        router.push(href);
      }}
    >
      {children}
    </Link>
  );
}
