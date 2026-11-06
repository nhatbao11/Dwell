import Link from 'next/link';
import { CircleDashed, ImageIcon, ReceiptText } from '@/components/ui/icons';
import { Suspense } from 'react';
import { SearchForm, SearchFormFields } from '@/features/rentals/components/search/SearchForm';
import type { RentalSearchParams } from '@/features/rentals/types';
import { listingSearchHref } from '@/lib/routes';
import { RENTAL_DISTRICTS } from '@/features/rentals/config/search-options';
import { getRentalAreas, RentalDataError } from '@/features/rentals/data/rentals.server';

async function QuickAreas() {
  let areas: { district: string; listingCount: number }[];
  try {
    areas = await getRentalAreas();
  } catch (error) {
    if (!(error instanceof RentalDataError)) throw error;
    areas = RENTAL_DISTRICTS.map((district) => ({ district, listingCount: 0 }));
  }
  return (
    <div className="quick-areas flex min-w-0 flex-1 items-center gap-3 overflow-x-auto sm:flex-none">
      {areas.slice(0, 6).map(({ district }, index) => (
        <span key={district} className="flex shrink-0 items-center gap-3">
          {index > 0 && <span aria-hidden="true" className="h-3 border-l border-border" />}
          <Link
            href={listingSearchHref(district)}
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
      <section aria-labelledby="hero-title" className="bg-navy pb-5 text-white sm:pb-0">
        <div className="page-container pt-8 pb-7 sm:pt-12 sm:pb-10 lg:pt-16 lg:pb-[72px]">
          <div className="grid items-end gap-12 lg:grid-cols-[7fr_5fr] lg:gap-14">
            <div>
              <h1 id="hero-title" className="hero-title">
                Tìm nơi
                <br />
                thuộc về bạn.
              </h1>
              <p className="mt-5 max-w-[440px] text-base leading-[1.75] text-info-border">
                Khám phá không gian sống phù hợp với thông tin rõ ràng và chi phí minh bạch.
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
          <Suspense fallback={<SearchFormFields />}>
            <SearchForm searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
      <div className="page-container pt-4 sm:pt-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border pb-4">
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
