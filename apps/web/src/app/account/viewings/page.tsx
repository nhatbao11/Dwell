// Browser-only demo session intentionally defers these segments until hydration.
export const instant = false;
import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ViewingsPageView } from '@/features/account/ViewingsPageView';

export const metadata: Metadata = {
  title: 'Lịch xem phòng',
  description:
    'Theo dõi lịch xem phòng, đề xuất đổi lịch và cập nhật từ người cho thuê trên Dwell.',
};
export default function Page() {
  return (
    <Suspense
      fallback={
        <div aria-busy="true">
          <h1 className="section-title">Lịch xem phòng</h1>
          <div className="mt-6 h-96 animate-pulse rounded-xl bg-white" />
        </div>
      }
    >
      <ViewingsPageView />
    </Suspense>
  );
}
