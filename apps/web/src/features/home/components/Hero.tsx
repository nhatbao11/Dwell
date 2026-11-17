import Link from 'next/link';
import {
  BedDouble,
  Building2,
  CircleDashed,
  Home,
  ImageIcon,
  ReceiptText,
  Sofa,
  Store,
} from '@/components/ui/icons';
import { Suspense } from 'react';
import { PropertyType } from '@dwell/types';
import { SearchForm, SearchFormFields } from '@/features/rentals/components/search/SearchForm';
import type { RentalSearchParams } from '@/features/rentals/types';
import { listingSearchHref } from '@/lib/routes';

const QUICK_CATEGORIES = [
  {
    label: 'Phòng trọ',
    propertyType: PropertyType.BOARDING_HOUSE,
    typeLabel: 'Phòng trọ',
    icon: Home,
  },
  {
    label: 'Studio',
    propertyType: PropertyType.MINI_APARTMENT,
    typeLabel: 'Studio',
    icon: BedDouble,
  },
  {
    label: 'Căn hộ dịch vụ',
    propertyType: PropertyType.APARTMENT,
    typeLabel: 'Căn hộ dịch vụ',
    icon: Sofa,
  },
  {
    label: 'Căn hộ',
    propertyType: PropertyType.APARTMENT,
    typeLabel: 'Căn hộ',
    icon: Building2,
  },
  {
    label: 'Mặt bằng kinh doanh',
    propertyType: PropertyType.COMMERCIAL_SPACE,
    typeLabel: 'Mặt bằng',
    icon: Store,
  },
] as const;

function QuickCategories() {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden xl:flex-none">
      {QUICK_CATEGORIES.map(({ label, propertyType, typeLabel, icon: Icon }) => (
        <Link
          key={label}
          href={listingSearchHref(undefined, propertyType, typeLabel)}
          className="inline-flex min-h-8.5 shrink-0 items-center justify-center gap-1.5 rounded-full border border-border bg-surface/80 px-3.5 py-1.5 text-label font-medium text-navy transition-colors hover:border-navy hover:bg-navy hover:text-white active:scale-[0.98]"
        >
          <Icon size={14} className="shrink-0 opacity-85" />
          <span>{label}</span>
        </Link>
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
              <p className="mt-2 max-w-[460px] text-[13.5px] leading-relaxed text-info-border sm:mt-4 sm:text-base sm:leading-[1.75]">
                Tìm phòng trọ, studio, căn hộ và mặt bằng kinh doanh phù hợp với thông tin rõ ràng
                và chi phí minh bạch.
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
          <Suspense fallback={<SearchFormFields mobileDropdowns />}>
            <SearchForm searchParams={searchParams} mobileDropdowns />
          </Suspense>
        </div>
      </section>
      <div className="page-container pt-3.5 sm:pt-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border pb-3.5 sm:pb-4">
          <span className="shrink-0 text-label text-muted">Tìm nhanh:</span>
          <QuickCategories />
        </div>
      </div>
    </>
  );
}
