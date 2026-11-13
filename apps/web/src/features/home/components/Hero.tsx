import Link from 'next/link';
import { CircleDashed, ImageIcon, ReceiptText } from '@/components/ui/icons';
import { Suspense } from 'react';
import { SearchForm, SearchFormFields } from '@/features/rentals/components/search/SearchForm';
import type { RentalSearchParams } from '@/features/rentals/types';
import { listingSearchHref } from '@/lib/routes';
import { RENTAL_DISTRICTS, normalizeRegion } from '@/features/rentals/config/search-options';
import { getRentalAreas, RentalDataError } from '@/features/rentals/data/rentals.server';

const PRIORITY_MAIN_DISTRICTS = [
  'TP. Thủ Đức',
  'Quận 1',
  'Quận 7',
  'Bình Thạnh',
  'Quận 3',
  'Quận 10',
  'Phú Nhuận',
  'Tân Bình',
].map(normalizeRegion);

async function QuickAreas() {
  let areas: { district: string; province?: string; listingCount: number }[];
  try {
    areas = await getRentalAreas();
  } catch (error) {
    if (!(error instanceof RentalDataError)) throw error;
    areas = RENTAL_DISTRICTS.map((district) => ({
      district,
      province: 'Thành phố Hồ Chí Minh',
      listingCount: 0,
    }));
  }

  // Chỉ giữ các quận/thành phố chính (bỏ cấp phường/xã lẻ) và lấy tối đa 4 quận tiêu biểu
  const districtOnly = areas.filter(
    ({ district }) => !/^(phường|xã|thị trấn)\b/i.test(district.trim()),
  );
  const sortedMainDistricts = [...(districtOnly.length ? districtOnly : areas)]
    .sort((a, b) => {
      const rankA = PRIORITY_MAIN_DISTRICTS.indexOf(normalizeRegion(a.district));
      const rankB = PRIORITY_MAIN_DISTRICTS.indexOf(normalizeRegion(b.district));
      const scoreA = rankA === -1 ? 999 : rankA;
      const scoreB = rankB === -1 ? 999 : rankB;
      if (scoreA !== scoreB) return scoreA - scoreB;
      return b.listingCount - a.listingCount;
    })
    .slice(0, 4);

  return (
    <div className="quick-areas flex min-w-0 flex-1 items-center gap-3 overflow-x-auto pb-0.5 xl:flex-none">
      {sortedMainDistricts.map(({ district, province }, index) => (
        <span key={district} className="flex shrink-0 items-center gap-3">
          {index > 0 && <span aria-hidden="true" className="h-3 border-l border-border" />}
          <Link
            href={listingSearchHref(district, undefined, undefined, province)}
            className="text-link min-h-9 shrink-0 text-label font-medium text-navy underline decoration-border underline-offset-4 hover:decoration-navy"
          >
            {district}
          </Link>
        </span>
      ))}
    </div>
  );
}

export function Hero({ searchParams }: { searchParams: Promise<RentalSearchParams> }) {
  const promises = [
    { icon: ReceiptText, text: 'Tiền thuê, tiền cọc và từng khoản phí đứng thành dòng riêng.' },
    { icon: ImageIcon, text: 'Ảnh do người đăng tải lên cho chính căn nhà đó.' },
    { icon: CircleDashed, text: 'Khoản chưa có thông tin được ghi rõ là chưa cung cấp.' },
  ];
  return (
    <>
      <section aria-labelledby="hero-title" className="bg-navy pb-3.5 text-white sm:pb-0">
        <div className="page-container pt-4 pb-3.5 sm:pt-12 sm:pb-10 lg:pt-16 lg:pb-[72px]">
          <div className="grid items-end gap-6 lg:grid-cols-[7fr_5fr] lg:gap-14">
            <div>
              <h1 id="hero-title" className="hero-title">
                Tìm nơi thuộc về bạn.
              </h1>
              <p className="mt-2 max-w-[440px] text-[13.5px] leading-relaxed text-info-border sm:mt-4 sm:text-base sm:leading-[1.75]">
                Tìm phòng trọ, studio và căn hộ phù hợp với thông tin rõ ràng và chi phí minh bạch.
              </p>
            </div>
            <ul className="hidden space-y-4 border-l border-white/15 pb-1.5 pl-8 lg:block">
              {promises.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-start gap-3">
                  <Icon size={17} className="mt-1 shrink-0 text-[#a9bad1]" />
                  <span className="max-w-[360px] text-sm leading-relaxed text-info-border">
                    {text}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="page-container relative z-10">
          <Suspense fallback={<SearchFormFields stickyOnScroll />}>
            <SearchForm searchParams={searchParams} stickyOnScroll />
          </Suspense>
        </div>
      </section>
      <div className="page-container pt-3.5 sm:pt-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border pb-3.5 sm:pb-4">
          <span className="shrink-0 text-label text-muted">Tìm nhanh:</span>
          <Suspense fallback={<div className="h-9 flex-1 animate-pulse rounded-full bg-surface" />}>
            <QuickAreas />
          </Suspense>
          <p className="w-full text-caption text-muted xl:ml-auto xl:w-auto">
            Ngân sách là tiền thuê, chưa gồm phí định kỳ.
          </p>
        </div>
      </div>
    </>
  );
}
