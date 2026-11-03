import { Suspense } from 'react';
import type { Metadata } from 'next';
import { SearchPageView, SearchPageSkeleton } from '@/features/rentals/SearchPageView';
import type { RentalSearchParams } from '@/features/rentals/types';

export function generateMetadata(): Metadata {
  return {
    title: 'Tìm phòng trọ, studio và căn hộ cho thuê',
    description:
      'Lọc phòng theo khu vực, giá thuê, diện tích, nội thất và tiện ích. Đọc chi phí rõ ràng trước khi liên hệ chủ nhà.',
    openGraph: {
      title: 'Tìm nơi ở phù hợp | Dwell',
      description: 'Tìm phòng theo ngân sách, điều kiện và tiện ích bạn cần.',
      locale: 'vi_VN',
      type: 'website',
      siteName: 'Dwell',
    },
  };
}
export default function SearchPage({
  searchParams,
}: {
  searchParams: Promise<RentalSearchParams>;
}) {
  return (
    <Suspense fallback={<SearchPageSkeleton />}>
      <SearchPageView searchParams={searchParams} />
    </Suspense>
  );
}
