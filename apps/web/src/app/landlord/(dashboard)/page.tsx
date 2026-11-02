// Browser-only demo session intentionally defers these segments until hydration.
export const instant = false;
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { OverviewView } from '@/features/landlord/OverviewView';
export const metadata: Metadata = {
  title: 'Tổng quan chủ nhà',
  robots: { index: false, follow: false },
};
export default function Page() {
  return (
    <Suspense fallback={<p className="text-muted">Đang tải giao diện…</p>}>
      <OverviewView />
    </Suspense>
  );
}
