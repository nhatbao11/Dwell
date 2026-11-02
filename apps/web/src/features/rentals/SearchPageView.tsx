import Link from 'next/link';
import { ChevronRight, SearchX, X } from 'lucide-react';
import { SiteLayout } from '@/components/layout/SiteLayout';
import { getRentalTypeCounts, searchRentals } from './data/rentals.server';
import type { RentalSearchParams } from './types';
import {
  getRentalFilterChips,
  parseRentalSearchParams,
  rentalSearchHref,
} from './utils/search-params';
import { RENTAL_PAGE_SIZE } from './config/search-options';
import { RoomCard } from './components/RoomCard';
import { RentalFilters } from './components/search/RentalFilters';
import { SearchToolbar } from './components/search/SearchToolbar';
import { SearchSort } from './components/search/SearchSort';
import { SearchQueryInputs } from './components/search/SearchQueryInputs';
import { SaveSearchButton } from './components/search/SaveSearchButton';

export async function SearchPageView({
  searchParams,
}: {
  searchParams: Promise<RentalSearchParams>;
}) {
  const query = parseRentalSearchParams(await searchParams);
  const [result, typeCounts] = await Promise.all([
    searchRentals(query),
    getRentalTypeCounts(query),
  ]);
  const chips = getRentalFilterChips(query);
  const title = query.district
    ? `Cho thuê nhà tại ${query.district}, TP. Hồ Chí Minh`
    : 'Tìm một nơi ở phù hợp với bạn';
  return (
    <SiteLayout footerVariant="compact">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'SearchResultsPage',
            name: 'Tìm nhà cho thuê — Dwell',
            description: 'Bản dựng tìm kiếm trên dữ liệu mẫu, chưa được xác minh.',
            inLanguage: 'vi-VN',
            isPartOf: { '@type': 'WebSite', name: 'Dwell' },
          }).replace(/</g, '\\u003c'),
        }}
      />
      <main id="noi-dung" className="bg-surface/55 pb-16 sm:pb-20">
        <div className="border-b border-border bg-white pb-6 sm:pb-8">
          <div className="page-container">
            <nav
              aria-label="Đường dẫn"
              className="flex flex-wrap items-center gap-2 py-5 text-label text-muted"
            >
              <Link href="/" className="text-link">
                Trang chủ
              </Link>
              <ChevronRight size={14} />
              <span aria-current="page">Tìm nhà{query.district ? ` · ${query.district}` : ''}</span>
            </nav>
            <span className="inline-flex rounded-md border border-border bg-surface px-2.5 py-1 text-caption font-medium text-muted">
              Dữ liệu mẫu · Chưa được xác minh
            </span>
            <div className="mt-4 flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
              <div className="max-w-3xl">
                <h1 className="section-title">{title}</h1>
                <p className="mt-3 text-body text-muted">
                  <strong className="font-semibold text-navy">{result.total} tin phù hợp</strong>
                  <span className="mx-2" aria-hidden="true">
                    ·
                  </span>
                  Giá trên mỗi tin là tiền thuê, chưa gồm phí định kỳ.
                </p>
              </div>
              <SaveSearchButton
                key={rentalSearchHref(query, { page: 1, sort: 'newest' })}
                href={rentalSearchHref(query, { page: 1, sort: 'newest' })}
              />
            </div>
            <div className="mt-6 sm:mt-7">
              <SearchToolbar key={JSON.stringify(query)} query={query} />
            </div>
            {chips.length > 0 && (
              <div
                className="mt-5 flex flex-wrap items-center gap-2"
                aria-label="Bộ lọc đang áp dụng"
              >
                <span className="mr-1 text-label text-muted">Đang lọc theo</span>
                {chips.map((chip) => (
                  <Link
                    key={chip.label}
                    href={chip.href}
                    aria-label={`Bỏ lọc: ${chip.label}`}
                    className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-label text-navy hover:border-navy"
                  >
                    {chip.label}
                    <X size={14} className="shrink-0" />
                  </Link>
                ))}
                <Link
                  href="/search"
                  className="text-link px-2 text-label text-muted underline underline-offset-4"
                >
                  Xóa tất cả
                </Link>
              </div>
            )}
          </div>
        </div>
        <div className="page-container grid gap-6 pt-6 sm:pt-8 lg:grid-cols-[264px_minmax(0,1fr)] lg:gap-7">
          <RentalFilters query={query} typeCounts={typeCounts} />
          <section aria-label="Kết quả tìm phòng" className="min-w-0">
            <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <p role="status" className="text-label text-muted">
                {result.total ? (
                  <>
                    Hiển thị{' '}
                    <strong className="font-medium text-navy">
                      {(result.page - 1) * RENTAL_PAGE_SIZE + 1}–
                      {Math.min(result.page * RENTAL_PAGE_SIZE, result.total)}
                    </strong>{' '}
                    trong {result.total} tin
                  </>
                ) : (
                  '0 tin phù hợp'
                )}
              </p>
              <SearchSort value={query.sort}>
                <SearchQueryInputs query={query} exclude={['sort', 'page']} />
              </SearchSort>
            </div>
            {result.listings.length ? (
              <div className="grid gap-5 md:grid-cols-2">
                {result.listings.map((listing, index) => (
                  <RoomCard
                    key={listing.id}
                    listing={listing}
                    priority={index < 2}
                    showAvailability
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border bg-white px-5 py-16 text-center">
                <SearchX size={36} strokeWidth={1.4} className="mx-auto text-navy" />
                <h2 className="mt-4 text-xl font-semibold text-navy">Chưa có phòng phù hợp</h2>
                <p className="mx-auto mt-3 max-w-md text-body text-muted">
                  Thử bỏ bớt tiện ích hoặc mở rộng khu vực, giá thuê. Hiện có{' '}
                  {result.totalAvailable} tin mẫu; thông tin còn thiếu sẽ không được tính là đáp ứng
                  bộ lọc.
                </p>
                <Link href="/search" className="button-outline mt-6">
                  Xem tất cả tin mẫu
                </Link>
              </div>
            )}
            <p className="mt-6 text-center text-caption text-muted">
              Toàn bộ tin đăng, giá và hình ảnh trong trang là dữ liệu mẫu, chưa được xác minh.
            </p>
            {result.pageCount > 1 && (
              <nav
                aria-label="Phân trang kết quả"
                className="mt-6 flex flex-wrap justify-center gap-2"
              >
                {Array.from({ length: result.pageCount }, (_, index) => index + 1).map((page) => (
                  <Link
                    key={page}
                    href={rentalSearchHref(query, { page })}
                    aria-current={page === result.page ? 'page' : undefined}
                    className={`flex size-11 items-center justify-center rounded-lg border ${page === result.page ? 'border-navy bg-navy text-white' : 'border-border bg-white text-navy'}`}
                  >
                    {page}
                  </Link>
                ))}
              </nav>
            )}
          </section>
        </div>
      </main>
    </SiteLayout>
  );
}

export function SearchPageSkeleton() {
  return (
    <SiteLayout footerVariant="compact">
      <main
        id="noi-dung"
        className="page-container py-12"
        aria-label="Đang tìm phòng"
        aria-busy="true"
      >
        <h1 className="section-title">Tìm nhà cho thuê</h1>
        <div className="mt-8 h-24 animate-pulse rounded-xl bg-surface" />
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-96 animate-pulse rounded-xl bg-surface" />
          ))}
        </div>
      </main>
    </SiteLayout>
  );
}
