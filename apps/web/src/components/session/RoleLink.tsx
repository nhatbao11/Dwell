'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useDemoSession, switchDemoRole, type DemoRole } from '@/lib/demo-session';
import type { ReactNode } from 'react';
export function RoleLink({
  role,
  href,
  children,
  className,
  onNavigate,
}: {
  role: DemoRole;
  href: string;
  children: ReactNode;
  className?: string;
  onNavigate?: () => void;
}) {
  const { session } = useDemoSession();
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
        switchDemoRole(role);
        router.push(href);
      }}
    >
      {children}
    </Link>
  );
}
