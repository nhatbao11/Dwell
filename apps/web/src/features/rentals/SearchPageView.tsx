import { Suspense } from 'react';
import Link from 'next/link';
import { UserRole } from '@dwell/types';
import { RoleLink } from '@/components/session/RoleLink';
import { MapPin } from '@/components/ui/icons';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  getRentalAreas,
  getRentalTypeCounts,
  getAdministrativeWards,
  searchRentals,
  RentalDataError,
} from './data/rentals.server';
import { RentalUnavailable } from './components/RentalUnavailable';
import type { RentalSearchParams, RentalSearchQuery } from './types';
import {
  parseRentalSearchParams,
  rentalSearchHref,
} from './utils/search-params';
import { RENTAL_PAGE_SIZE } from './config/search-options';
import { RoomCard } from './components/RoomCard';
import { RentalFilters } from './components/search/RentalFilters';
import { SearchToolbar } from './components/search/SearchToolbar';
import { SearchSort } from './components/search/SearchSort';
import { SearchQueryInputs } from './components/search/SearchQueryInputs';
import { ListingResultsContainer } from './components/search/ListingResultsContainer';

export async function SearchPageView({
  searchParams,
}: {
  searchParams: Promise<RentalSearchParams>;
}) {
  const query = parseRentalSearchParams(await searchParams);
  const targetLocation = query.province || query.district;
  let data;
  try {
    data = await Promise.all([
      getRentalTypeCounts(query),
      getRentalAreas(),
      getAdministrativeWards(targetLocation),
    ]);
  } catch (error) {
    if (!(error instanceof RentalDataError)) throw error;
    return (
      <main id="noi-dung" className="page-container py-12">
        <RentalUnavailable />
      </main>
    );
  }
  const [typeCounts, areas, initialWards] = data;
  const locationLabel =
    query.ward && query.province
      ? `${query.ward}, ${query.province}`
      : query.ward || query.province || query.district;
  const title = locationLabel
    ? `Cho thuê nhà tại ${locationLabel}`
    : 'Tìm một nơi ở phù hợp với bạn';
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'SearchResultsPage',
            name: 'Tìm nhà cho thuê — Dwell',
            description: 'Tìm nhà cho thuê theo khu vực, loại hình, ngân sách và tiện ích.',
            inLanguage: 'vi-VN',
            isPartOf: { '@type': 'WebSite', name: 'Dwell' },
          }).replace(/</g, '\\u003c'),
        }}
      />
      <main id="noi-dung" className="min-h-screen bg-surface/55 pb-16 sm:pb-20">
        {/* Sticky Top White Banner with Search Toolbar - Stays in place when scrolling */}
        <div className="sticky top-[68px] z-20 border-b border-border bg-white pt-4 pb-4 sm:pt-5 sm:pb-5 shadow-xs">
          <div className="page-container">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-3xl">
                <h1 className="text-[27px] leading-9 font-semibold tracking-[-0.012em] text-navy">
                  {title}
                </h1>
                <p className="mt-1.5 text-sm text-muted">
                  <Suspense fallback={<strong className="font-semibold text-navy">Đang kiểm tra tin...</strong>}>
                    <ListingCountHeader query={query} />
                  </Suspense>
                  <span className="mx-2" aria-hidden="true">
                    ·
                  </span>
                  Giá trên mỗi tin là tiền thuê, chưa gồm phí định kỳ.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 pb-1 sm:justify-end">
                <RoleLink role={UserRole.TENANT} href="/account/search" className="button-solid">
                  <MapPin size={17} />
                  Tìm nhà gần nơi làm việc
                </RoleLink>
              </div>
            </div>
            <div className="mt-4 sm:mt-5">
              <SearchToolbar query={query} areas={areas} />
            </div>
          </div>
        </div>

        {/* Results Content Area - Preserves exact original page-container position */}
        <div className="page-container pt-2.5 sm:pt-3">
          {/* Mobile Filter Button for smaller screens */}
          <div className="mb-4 2xl:hidden">
            <RentalFilters
              query={query}
              typeCounts={typeCounts}
              areas={areas}
              initialWards={initialWards}
              mode="mobile"
            />
          </div>

          {/* Main Listings Section */}
          <section aria-label="Kết quả tìm phòng" className="min-w-0">
            <ListingResultsContainer>
              <Suspense key={rentalSearchHref(query)} fallback={<ListingResultsSkeleton />}>
                <ListingResultsSection query={query} />
              </Suspense>
            </ListingResultsContainer>
          </section>
        </div>

        {/* Outside Filter Sidebar: Sát với navbar ở ngoài khung bên phải */}
        <aside
          aria-label="Bộ lọc tìm phòng ngoài khung"
          className="hidden 2xl:block fixed top-[70px] z-25 w-[340px] max-h-[calc(100vh-80px)] overflow-y-auto pr-1"
          style={{ left: 'calc(50% + 38rem + 0.75rem)' }}
        >
          <RentalFilters
            query={query}
            typeCounts={typeCounts}
            areas={areas}
            initialWards={initialWards}
            mode="desktop"
          />
        </aside>
      </main>
    </>
  );
}

async function ListingCountHeader({ query }: { query: RentalSearchQuery }) {
  try {
    const result = await searchRentals(query);
    return <strong className="font-semibold text-navy">{result.total} tin phù hợp</strong>;
  } catch {
    return <strong className="font-semibold text-navy">Tin cho thuê</strong>;
  }
}

async function ListingResultsSection({ query }: { query: RentalSearchQuery }) {
  let result;
  try {
    result = await searchRentals(query);
  } catch (error) {
    if (error instanceof RentalDataError) {
      return <RentalUnavailable />;
    }
    throw error;
  }

  return (
    <>
      <div className="mb-3 flex flex-col justify-between gap-2 border-b border-border pb-2.5 sm:flex-row sm:items-center">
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
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
        <EmptyState
          title="Chưa có phòng phù hợp"
          description={`Thử bỏ bớt tiện ích hoặc mở rộng khu vực, giá thuê. Hiện có ${result.totalAvailable} tin đang công khai; thông tin còn thiếu sẽ không được tính là đáp ứng bộ lọc.`}
          actions={
            <Link href="/search" className="button-outline">
              Xem tất cả tin đăng
            </Link>
          }
        />
      )}
      {result.pageCount > 1 && (
        <nav
          aria-label="Phân trang kết quả"
          className="mt-6 flex flex-wrap justify-center gap-2"
        >
          {Array.from({ length: result.pageCount }, (_, index) => index + 1).map((page) => (
            <Link
              key={page}
              href={rentalSearchHref(query, { page })}
              scroll={false}
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(
                    new CustomEvent('dwell:search-loading', { detail: { loading: true } }),
                  );
                }
              }}
              aria-current={page === result.page ? 'page' : undefined}
              className={`flex size-11 items-center justify-center rounded-lg border ${page === result.page ? 'border-navy bg-navy text-white' : 'border-border bg-white text-navy'}`}
            >
              {page}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}

function ListingResultsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tìm kiếm tin đăng...">
      <div className="mb-3 flex flex-col justify-between gap-2 border-b border-border pb-2.5 sm:flex-row sm:items-center">
        <div className="h-4 w-40 animate-pulse rounded bg-surface" />
        <div className="h-7 w-40 animate-pulse rounded bg-surface" />
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm"
          >
            <div className="aspect-[4/3] w-full animate-pulse bg-surface" />
            <div className="space-y-3 p-4">
              <div className="h-5 w-3/4 animate-pulse rounded bg-surface" />
              <div className="h-4 w-1/2 animate-pulse rounded bg-surface" />
              <div className="flex justify-between pt-2">
                <div className="h-6 w-1/3 animate-pulse rounded bg-surface" />
                <div className="h-4 w-1/4 animate-pulse rounded bg-surface" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SearchPageSkeleton() {
  return (
    <>
      <main
        id="noi-dung"
        className="page-container py-12"
        aria-label="Đang tìm phòng"
        aria-busy="true"
      >
        <h1 className="section-title">Tìm nhà cho thuê</h1>
        <div className="mt-8 h-24 animate-pulse rounded-xl bg-surface" />
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-96 animate-pulse rounded-xl bg-surface" />
          ))}
        </div>
      </main>
    </>
  );
}
