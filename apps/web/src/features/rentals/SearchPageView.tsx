import { RENTAL_PAGE_SIZE } from './config/search-options';
import { JsonLd } from '@/components/seo/JsonLd';
import { absoluteUrl } from '@/config/seo';
import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { UserRole } from '@dwell/types';
import { RoleLink } from '@/components/session/RoleLink';
import { MapPin, X } from '@/components/ui/icons';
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
  getRentalFilterChips,
  parseRentalSearchParams,
  rentalSearchHref,
} from './utils/search-params';
import { RentalFilters } from './components/search/RentalFilters';
import { SearchToolbar } from './components/search/SearchToolbar';
import { SearchSort } from './components/search/SearchSort';
import { SearchQueryInputs } from './components/search/SearchQueryInputs';
import { ListingResultsContainer } from './components/search/ListingResultsContainer';
import { RentalListingFeed } from './components/search/RentalListingFeed';

export async function SearchPageView({
  searchParams,
}: {
  searchParams: Promise<RentalSearchParams>;
}) {
  const query = parseRentalSearchParams(await searchParams);
  const targetLocation = query.province || query.district;
  // Warm searchRentals in parallel with facets and areas to avoid a sequential waterfall.
  void searchRentals(query).catch(() => {});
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
  const filterChips = getRentalFilterChips(query);
  const activeArea =
    query.ward || (query.district && query.district !== query.province ? query.district : '');
  const locationLabel =
    activeArea && query.province
      ? `${activeArea}, ${query.province}`
      : activeArea || query.province || query.district;
  const title = locationLabel
    ? `Cho thuê nhà tại ${locationLabel}`
    : 'Tìm một nơi ở phù hợp với bạn';
  return (
    <>
      <main id="noi-dung" className="min-h-screen bg-surface/55 pb-16 sm:pb-20">
        {/* Mobile keeps workplace search and filters on one row; desktop keeps the search plate. */}
        <div className="contents sm:sticky sm:top-[68px] sm:z-20 sm:flex sm:flex-col sm:border-b sm:border-border sm:bg-white sm:pt-5 sm:pb-5 sm:shadow-xs">
          <div className="relative z-25 hidden border-b border-border bg-white py-2 sm:order-2 sm:block sm:z-auto sm:mt-5 sm:border-0 sm:bg-transparent sm:p-0">
            <div className="page-container">
              <SearchToolbar query={query} areas={areas} />
            </div>
          </div>

          <div className="sticky top-[52px] z-20 border-b border-border bg-white py-2 shadow-xs sm:static sm:order-1 sm:z-auto sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
            <div className="page-container">
              <div className="flex items-center justify-between gap-2 sm:gap-4">
                <div className="sr-only sm:not-sr-only sm:max-w-3xl">
                  <h1 className="text-[27px] leading-9 font-semibold tracking-[-0.012em] text-navy">
                    {title}
                  </h1>
                </div>
                <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:flex-wrap sm:justify-end sm:gap-2.5">
                  <RoleLink
                    role={UserRole.TENANT}
                    href="/account/search"
                    className="inline-flex h-10 min-w-0 items-center justify-center gap-1.5 rounded-lg bg-navy px-2.5 text-xs font-medium text-white shadow-xs transition hover:bg-navy/90 active:scale-[0.98] sm:inline-flex sm:h-10 sm:gap-2 sm:px-4 sm:text-sm"
                  >
                    <MapPin size={14} className="shrink-0 sm:size-4" />
                    <span className="truncate">Tìm nhà gần nơi làm việc</span>
                  </RoleLink>
                  <RentalFilters
                    query={query}
                    typeCounts={typeCounts}
                    areas={areas}
                    initialWards={initialWards}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Results Content Area */}
        <div className="page-container pt-3 sm:pt-4">
          {filterChips.length > 0 && (
            <div
              aria-label="Bộ lọc đang áp dụng"
              className="mb-3 flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:hidden"
            >
              {filterChips.map((chip) => (
                <Link
                  key={chip.key}
                  href={chip.href}
                  scroll={false}
                  className="inline-flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-navy/20 bg-info-soft/80 pr-2 pl-2.5 text-xs font-medium text-navy transition hover:border-navy/40 hover:bg-info-soft"
                  aria-label={`Bỏ bộ lọc ${chip.label}`}
                >
                  <span>{chip.label}</span>
                  <X size={12} className="shrink-0 text-navy/70" />
                </Link>
              ))}
              {filterChips.length > 1 && (
                <Link
                  href="/search"
                  scroll={false}
                  className="ml-1 shrink-0 text-xs font-semibold text-navy underline underline-offset-2 hover:text-info"
                >
                  Xóa tất cả
                </Link>
              )}
            </div>
          )}
          {/* Main Listings Section */}
          <section aria-label="Kết quả tìm phòng" className="min-w-0">
            <ListingResultsContainer>
              <Suspense key={rentalSearchHref(query)} fallback={<ListingResultsSkeleton />}>
                <ListingResultsSection query={query} />
              </Suspense>
            </ListingResultsContainer>
          </section>
        </div>
      </main>
    </>
  );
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

  if (query.page > result.pageCount) notFound();

  if (!result.listings.length) {
    return (
      <div data-dwell-search-total="0">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
          <p role="status" className="text-label text-muted">
            0 tin phù hợp
          </p>
          <SearchSort key="empty-search-sort" value={query.sort}>
            <SearchQueryInputs query={query} exclude={['sort', 'page']} />
          </SearchSort>
        </div>
        <EmptyState
          title="Chưa có phòng phù hợp"
          description={`Thử bỏ bớt tiện ích hoặc mở rộng khu vực, giá thuê. Hiện có ${result.totalAvailable} tin đang công khai; thông tin còn thiếu sẽ không được tính là đáp ứng bộ lọc.`}
          actions={
            <Link href="/search" className="button-outline">
              Xem tất cả tin đăng
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div data-dwell-search-total={String(result.total)}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'SearchResultsPage',
              url: absoluteUrl(rentalSearchHref(query)),
              name: 'Tìm phòng trọ, studio và căn hộ cho thuê | Dwell',
              description:
                'Tra cứu phòng trọ, studio và căn hộ cho thuê theo khu vực, ngân sách, diện tích và tiện ích với bảng kê chi phí cố định hàng tháng.',
              inLanguage: 'vi-VN',
              isPartOf: {
                '@type': 'WebSite',
                '@id': absoluteUrl('/#website'),
                name: 'Dwell',
                url: absoluteUrl('/'),
              },
              publisher: { '@id': absoluteUrl('/#organization') },
              mainEntity: {
                '@type': 'ItemList',
                numberOfItems: result.listings.length,
                itemListElement: result.listings.map((room, index) => ({
                  '@type': 'ListItem',
                  position: (query.page - 1) * RENTAL_PAGE_SIZE + index + 1,
                  name: room.title,
                  url: absoluteUrl(`/rooms/${encodeURIComponent(room.id)}`),
                })),
              },
            },
            {
              '@type': 'Organization',
              '@id': absoluteUrl('/#organization'),
              name: 'Dwell',
              url: absoluteUrl('/'),
              logo: {
                '@type': 'ImageObject',
                url: absoluteUrl('/icon-512.png'),
                width: 512,
                height: 512,
              },
            },
          ],
        }}
      />
      <RentalListingFeed
        key={rentalSearchHref(query)}
        initialListings={result.listings}
        total={result.total}
        query={query}
        sortSlot={
          <SearchSort key="search-sort" value={query.sort}>
            <SearchQueryInputs query={query} exclude={['sort', 'page']} />
          </SearchSort>
        }
      />
      <nav aria-label="Phân trang kết quả" className="sr-only">
        {query.page > 1 && (
          <Link
            prefetch={false}
            href={rentalSearchHref(query, { page: query.page - 1 })}
            className="text-link"
          >
            Trang trước
          </Link>
        )}
        {query.page < result.pageCount && (
          <Link
            prefetch={false}
            href={rentalSearchHref(query, { page: query.page + 1 })}
            className="text-link"
          >
            Trang sau
          </Link>
        )}
      </nav>
    </div>
  );
}

function ListingResultsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tìm kiếm tin đăng...">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
        <div className="h-4 w-36 animate-pulse rounded bg-surface sm:w-40" />
        <div className="h-7 w-44 animate-pulse rounded bg-surface" />
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
        {Array.from({ length: 9 }, (_, index) => index + 1).map((i) => (
          <div
            key={i}
            className="overflow-hidden rounded-xl border border-border bg-white shadow-xs"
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
    <main
      id="noi-dung"
      className="min-h-screen bg-surface/55 pb-16 sm:pb-20"
      aria-label="Đang tìm phòng"
      aria-busy="true"
    >
      <div className="border-b border-border bg-white py-4">
        <div className="page-container space-y-3">
          <div className="flex justify-between gap-2 lg:justify-end">
            <div className="h-10 w-48 animate-pulse rounded-lg bg-surface" />
            <div className="h-10 w-24 animate-pulse rounded-lg bg-surface" />
          </div>
          <div className="h-20 animate-pulse rounded-2xl bg-surface lg:h-[72px]" />
        </div>
      </div>
      <div className="page-container pt-4">
        <ListingResultsSkeleton />
      </div>
    </main>
  );
}
