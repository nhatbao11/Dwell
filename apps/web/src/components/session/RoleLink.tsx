'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession, switchRole, type WorkspaceRole } from '@/lib/auth-session';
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
        switchRole(role);
        router.push(href);
      }}
    >
      {children}
    </Link>
  );
}
