// Browser-only demo session defers the page until hydration.
export const instant = false;
import type { Metadata } from 'next';
import { AccountShell } from '@/features/account/components/AccountShell';
import { getAccountActivityData } from '@/features/account/data/account.server';
import { SavedPageView } from '@/features/rentals/SavedPageView';

export function generateMetadata(): Metadata {
  return {
    title: 'Đã lưu — Tin đăng & Tìm kiếm đã lưu',
    description:
      'Tin và tìm kiếm bạn giữ lại để xem sau. Giá và phí có thể đã thay đổi kể từ lần bạn lưu.',
  };
}

export default async function SavedPage() {
  const activity = await getAccountActivityData();

  return (
    <AccountShell activeNav="/saved" activity={activity}>
      <SavedPageView />
    </AccountShell>
  );
}
