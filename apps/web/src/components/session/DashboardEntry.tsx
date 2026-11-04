'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession, refreshSession, roleHome } from '@/lib/auth-session';
export function DashboardEntry() {
  const { session, ready, error } = useSession();
  const router = useRouter();
  const role = session?.role;
  useEffect(() => {
    if (ready && !error) router.replace(role ? roleHome(role) : '/login');
  }, [ready, error, role, router]);
  return (
    <main id="noi-dung" className="page-container py-12 text-muted">
      {error ? (
        <>
          <p role="alert" className="text-error">
            {error}
          </p>
          <button
            type="button"
            className="button-outline mt-4"
            onClick={() => void refreshSession()}
          >
            Thử lại
          </button>
        </>
      ) : (
        'Đang mở không gian của bạn…'
      )}
    </main>
  );
}
