import { publicPageMetadata } from '@/lib/seo';
import { SITE_DESCRIPTION } from '@/config/seo';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { HomePageView } from '@/features/home/HomePageView';
import type { RentalSearchParams } from '@/features/rentals/types';

export function generateMetadata(): Metadata {
  return publicPageMetadata({
    title: 'Tìm phòng trọ, studio và căn hộ cho thuê',
    description: SITE_DESCRIPTION,
    path: '/',
  });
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
