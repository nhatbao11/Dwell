// Browser-only demo session intentionally defers these segments until hydration.
export const instant = false;
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ListingsView } from '@/features/landlord/ListingsView';
export const metadata: Metadata = {
  title: 'Tin đăng của bạn',
  robots: { index: false, follow: false },
};
export default function Page() {
  return (
    <Suspense fallback={<p className="text-muted">Đang tải giao diện…</p>}>
      <ListingsView />
    </Suspense>
  );
}
