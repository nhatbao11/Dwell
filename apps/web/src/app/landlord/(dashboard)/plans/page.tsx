// Client session UI resolves after hydration.
export const instant = false;
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LANDLORD_PLANS_ENABLED } from '@/config/features';
import { Suspense } from 'react';
import { PlansView } from '@/features/landlord/PlansView';
export const metadata: Metadata = {
  title: 'Dwell',
  robots: { index: false, follow: false },
};
export default function Page() {
  if (!LANDLORD_PLANS_ENABLED) redirect('/landlord');
  return (
    <Suspense fallback={<p className="text-muted">Đang tải giao diện…</p>}>
      <PlansView />
    </Suspense>
  );
}
