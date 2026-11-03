import Link from 'next/link';
import { CircleDashed, ImageIcon, ReceiptText } from 'lucide-react';
import { Suspense } from 'react';
import { SearchForm, SearchFormFields } from '@/features/rentals/components/search/SearchForm';
import type { RentalSearchParams } from '@/features/rentals/types';
import { listingSearchHref } from '@/lib/routes';
import { RENTAL_DISTRICTS } from '@/features/rentals/config/search-options';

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
              <p className="mt-5 max-w-[440px] text-base leading-[1.75] text-[#c3d0e2]">
                Khám phá không gian sống phù hợp với thông tin rõ ràng và chi phí minh bạch.
              </p>
            </div>
            <ul className="hidden space-y-4 border-l border-white/15 pb-1.5 pl-8 lg:block">
              {promises.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-start gap-3">
                  <Icon size={17} strokeWidth={1.6} className="mt-1 shrink-0 text-[#a9bad1]" />
                  <span className="max-w-[360px] text-sm leading-relaxed text-[#c3d0e2]">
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
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-border pb-4">
          <span className="text-label text-muted">Tìm nhanh:</span>
          <div className="quick-areas flex min-w-0 flex-1 items-center gap-4 overflow-x-auto sm:flex-none">
            {RENTAL_DISTRICTS.slice(0, 5).map((d) => (
              <Link
                key={d}
                href={listingSearchHref(d)}
                className="text-link shrink-0 text-label font-medium xl:min-h-8 text-navy underline decoration-border underline-offset-4"
              >
                {d.replace('Quận Bình Thạnh', 'Bình Thạnh')}
              </Link>
            ))}
          </div>
          <p className="w-full text-caption text-muted xl:ml-auto xl:w-auto">
            Ngân sách là tiền thuê, chưa gồm phí định kỳ.
          </p>
        </div>
      </div>
    </>
  );
}
