'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw } from '@/components/ui/icons';
import { useSession, refreshSession, sessionHome } from '@/lib/auth-session';
export function DashboardEntry() {
  const { session, ready, error } = useSession();
  const router = useRouter();
  const role = session?.role;
  useEffect(() => {
    if (ready && !error) router.replace(session ? sessionHome(session) : '/login');
  }, [ready, error, role, router, session]);
  return (
    <main id="noi-dung" className="page-container py-12 text-muted">
      {error ? (
        <>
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
        </>
      ) : (
        'Đang mở không gian của bạn…'
      )}
    </main>
  );
}
