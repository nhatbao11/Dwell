import type { Metadata } from 'next';
import { Suspense } from 'react';
import { HomePageView } from '@/features/home/HomePageView';
import type { RentalSearchParams } from '@/features/rentals/types';

export function generateMetadata(): Metadata {
  return {
    title: 'Dwell',
    description:
      'Tìm phòng trọ, studio và căn hộ với thông tin rõ ràng, chi phí minh bạch. Khám phá không gian sống phù hợp cùng Dwell.',
    openGraph: {
      title: 'Dwell — Tìm nơi thuộc về bạn',
      description:
        'Một nơi ở. Một khởi đầu mới. Khám phá không gian sống phù hợp với chi phí rõ ràng.',
      locale: 'vi_VN',
      type: 'website',
      siteName: 'Dwell',
    },
  };
}
export default function Home({ searchParams }: { searchParams: Promise<RentalSearchParams> }) {
  return (
    <Suspense
      fallback={
        <main id="noi-dung" className="page-container py-12">
          Đang tải phòng…
        </main>
      }
    >
      <HomePageView searchParams={searchParams} />
    </Suspense>
  );
}
