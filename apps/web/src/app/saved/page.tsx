import type { Metadata } from 'next';
import { SiteLayout } from '@/components/layout/SiteLayout';
import { getSavedRentals, getSavedSearches } from '@/features/rentals/data/rentals.server';
import { SavedPageView } from '@/features/rentals/SavedPageView';

export function generateMetadata(): Metadata {
  return {
    title: 'Đã lưu — Tin đăng & Tìm kiếm đã lưu',
    description:
      'Tin và tìm kiếm bạn giữ lại để xem sau. Giá và phí có thể đã thay đổi kể từ lần bạn lưu.',
  };
}

export default async function SavedPage() {
  const [initialListings, initialSearches] = await Promise.all([
    getSavedRentals(),
    getSavedSearches(),
  ]);

  return (
    <SiteLayout
      footerVariant="compact"
      user={{ name: 'Trần Thu Hà', initials: 'TH' }}
      activeNav="/saved"
    >
      <SavedPageView initialListings={initialListings} initialSearches={initialSearches} />
    </SiteLayout>
  );
}
