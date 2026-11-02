'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useDemoSession, roleHome } from '@/lib/demo-session';
export function DashboardEntry() {
  const { session, ready } = useDemoSession();
  const router = useRouter();
  const role = session?.role;
  useEffect(() => {
    if (ready) router.replace(role ? roleHome(role) : '/login');
  }, [ready, role, router]);
  return (
    <main id="noi-dung" className="page-container py-12 text-muted">
      Đang mở không gian của bạn…
    </main>
  );
}
