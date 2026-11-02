// Browser-only demo session intentionally defers these segments until hydration.
export const instant = false;
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ListingWizard } from '@/features/landlord/wizard/ListingWizard';
export const metadata: Metadata = {
  title: 'Đăng tin cho thuê',
  robots: { index: false, follow: false },
};
export default function Page() {
  return (
    <Suspense fallback={<p className="page-container py-12 text-muted">Đang mở trình đăng tin…</p>}>
      <ListingWizard />
    </Suspense>
  );
}
