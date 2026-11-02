// Browser-only demo session defers the page until hydration.
export const instant = false;
import type { Metadata } from 'next';
import { AccountShell } from '@/features/account/components/AccountShell';
import { getAccountProfile, getAccountActivityData } from '@/features/account/data/account.server';
import { getSavedRentals } from '@/features/rentals/data/rentals.server';
import { SavedPageView } from '@/features/rentals/SavedPageView';

export function generateMetadata(): Metadata {
  return {
    title: 'Đã lưu — Tin đăng & Tìm kiếm đã lưu',
    description:
      'Tin và tìm kiếm bạn giữ lại để xem sau. Giá và phí có thể đã thay đổi kể từ lần bạn lưu.',
  };
}

export default async function SavedPage() {
  const [initialListings, profile, activity] = await Promise.all([
    getSavedRentals(),
    getAccountProfile(),
    getAccountActivityData(),
  ]);

  return (
    <AccountShell
      activeNav="/saved"
      profile={profile}
      activity={activity}
      savedCount={initialListings.length}
    >
      <SavedPageView />
    </AccountShell>
  );
}
