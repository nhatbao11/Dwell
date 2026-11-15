import { publicPageMetadata } from '@/lib/seo';
import {
  parseRentalSearchParams,
  isRentalSearchActive,
  rentalSearchHref,
} from '@/features/rentals/utils/search-params';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SearchPageSkeleton, SearchPageView } from '@/features/rentals/SearchPageView';
import type { RentalSearchParams } from '@/features/rentals/types';
import { searchRentals, RentalDataError } from '@/features/rentals/data/rentals.server';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<RentalSearchParams>;
}): Promise<Metadata> {
  const query = parseRentalSearchParams(await searchParams);
  const filtered = isRentalSearchActive(query) || query.sort !== 'newest';
  let index = !filtered;
  if (index) {
    try {
      const result = await searchRentals(query);
      index = result.listings.length > 0 && query.page <= result.pageCount;
    } catch (error) {
      if (!(error instanceof RentalDataError)) throw error;
      index = false;
    }
  }
  const location = [query.ward, query.district || query.province].filter(Boolean).join(', ');
  const title = location
    ? `Phòng trọ, studio và căn hộ cho thuê tại ${location}`
    : 'Tìm phòng trọ, studio và căn hộ cho thuê';
  const description = location
    ? `Danh sách phòng trọ, studio và căn hộ đang cho thuê tại ${location}. Xem rõ giá thuê cơ bản, tiền cọc, điện nước và phí dịch vụ hàng tháng trước khi đặt lịch xem phòng.`
    : 'Tra cứu phòng trọ, studio và căn hộ cho thuê theo khu vực, ngân sách, diện tích và tiện ích. Xem trước bảng kê tiền thuê cơ bản, tiền cọc và chi phí cố định hàng tháng trên Dwell.';
  return publicPageMetadata({
    title: `${title}${query.page > 1 ? ` — Trang ${query.page}` : ''}`,
    description,
    path: rentalSearchHref(query),
    // Arbitrary filter combinations are useful to visitors but create an unbounded crawl space.
    index,
  });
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
