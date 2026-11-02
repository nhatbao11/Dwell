// Browser-only demo session intentionally defers these segments until hydration.
export const instant = false;
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { MessagesView } from '@/features/landlord/MessagesView';
export const metadata: Metadata = {
  title: 'Liên hệ người thuê',
  robots: { index: false, follow: false },
};
export default function Page() {
  return (
    <Suspense fallback={<p className="text-muted">Đang tải giao diện…</p>}>
      <MessagesView />
    </Suspense>
  );
}
