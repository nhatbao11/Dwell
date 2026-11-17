'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Home,
  SearchX,
  Store,
  X,
} from '@/components/ui/icons';
import { PropertyType, type RentalListing } from '@dwell/types';
import { RoomCard } from '@/features/rentals/components/RoomCard';
import { listingSearchHref } from '@/lib/routes';

interface FeaturedListingsProps {
  listings: RentalListing[];
  residentialListings?: RentalListing[];
  commercialListings?: RentalListing[];
  total: number;
  totalAvailable: number;
  active: boolean;
  badges: string[];
}

function HorizontalListingCarousel({
  title,
  description,
  icon: Icon,
  listings,
  viewAllHref,
  viewAllLabel,
  emptyMessage,
  priorityFirstRow = false,
  iconContainerClassName,
}: {
  title: string;
  description: string;
  icon: typeof Home;
  listings: RentalListing[];
  viewAllHref: string;
  viewAllLabel: string;
  emptyMessage: string;
  priorityFirstRow?: boolean;
  iconContainerClassName?: string;
}) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const dragStateRef = useRef<{
    isDown: boolean;
    startX: number;
    scrollLeft: number;
    dragged: boolean;
  }>({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
    dragged: false,
  });

  const updateScrollState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 6);
    setCanScrollRight(maxScrollLeft - el.scrollLeft > 6);
    if (maxScrollLeft > 0) {
      setScrollProgress(Math.min(1, Math.max(0, el.scrollLeft / maxScrollLeft)));
    }
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    updateScrollState();
    el.addEventListener('scroll', updateScrollState, { passive: true });
    const ro = new ResizeObserver(updateScrollState);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', updateScrollState);
      ro.disconnect();
    };
  }, [listings.length, updateScrollState]);

  const scrollByStep = (direction: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const step = Math.max(280, Math.round(el.clientWidth * 0.82));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  return (
    <div className="min-w-0">
      <div>
        <div className="flex items-center justify-between gap-3 sm:gap-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <span
              className={`inline-flex size-7 shrink-0 items-center justify-center rounded-lg sm:size-8 ${
                iconContainerClassName ?? 'bg-info-soft text-navy'
              }`}
            >
              <Icon size={16} />
            </span>
            <h2 className="section-title min-w-0 truncate py-1 leading-snug sm:leading-normal">
              {title}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {listings.length > 1 && (
              <div
                className="hidden items-center gap-1.5 sm:flex"
                role="group"
                aria-label={`Điều hướng ${title}`}
              >
                <button
                  type="button"
                  aria-label="Lướt sang trái"
                  disabled={!canScrollLeft}
                  onClick={() => scrollByStep(-1)}
                  className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-white text-navy transition-colors hover:border-navy hover:bg-surface disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronLeft size={17} />
                </button>
                <button
                  type="button"
                  aria-label="Lướt sang phải"
                  disabled={!canScrollRight}
                  onClick={() => scrollByStep(1)}
                  className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-white text-navy transition-colors hover:border-navy hover:bg-surface disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            )}

            <Link
              href={viewAllHref}
              className="inline-flex items-center gap-1.5 py-1 text-label font-medium text-navy transition-colors hover:text-[#31588a]"
            >
              <span className="sm:hidden">
                Xem thêm{listings.length > 0 ? ` (${listings.length})` : ''}
              </span>
              <span className="hidden sm:inline">{viewAllLabel}</span>
              <ArrowRight size={15} className="shrink-0" />
            </Link>
          </div>
        </div>
        <p className="mt-2 hidden max-w-[580px] text-body leading-relaxed text-muted sm:block">
          {description}
        </p>
      </div>

      {listings.length > 0 ? (
        <>
          <div
            ref={scrollerRef}
            onMouseDown={(e) => {
              if (e.button !== 0 || !scrollerRef.current) return;
              dragStateRef.current = {
                isDown: true,
                startX: e.pageX - scrollerRef.current.offsetLeft,
                scrollLeft: scrollerRef.current.scrollLeft,
                dragged: false,
              };
            }}
            onMouseMove={(e) => {
              const state = dragStateRef.current;
              const el = scrollerRef.current;
              if (!state.isDown || !el) return;
              const x = e.pageX - el.offsetLeft;
              const walk = x - state.startX;
              if (Math.abs(walk) > 8) {
                state.dragged = true;
                el.scrollLeft = state.scrollLeft - walk;
              }
            }}
            onMouseUp={() => {
              dragStateRef.current.isDown = false;
              window.setTimeout(() => {
                dragStateRef.current.dragged = false;
              }, 0);
            }}
            onMouseLeave={() => {
              dragStateRef.current.isDown = false;
            }}
            onDragStart={(e) => e.preventDefault()}
            onClickCapture={(e) => {
              if (dragStateRef.current.dragged) {
                e.preventDefault();
                e.stopPropagation();
              }
            }}
            className="mt-6 flex gap-3 overflow-x-auto scroll-smooth pb-3 snap-x snap-mandatory overscroll-x-contain select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mt-7 sm:gap-5 sm:pb-2 lg:gap-7"
          >
            {listings.map((listing, idx) => (
              <div
                key={listing.id}
                className="w-[calc(50%-24px)] shrink-0 snap-start sm:w-[calc(50%-10px)] lg:w-[calc((100%-56px)/3)]"
              >
                <RoomCard
                  listing={listing}
                  priority={priorityFirstRow && idx < 4}
                  showAvailability
                />
              </div>
            ))}
          </div>

          {listings.length > 2 && (
            <div className="mt-2.5 flex items-center justify-center sm:hidden" aria-hidden="true">
              <div className="h-1 w-12 overflow-hidden rounded-full bg-border/90">
                <div
                  className="h-full w-4 rounded-full bg-navy/60 transition-transform duration-75 ease-out"
                  style={{
                    transform: `translateX(${scrollProgress * (48 - 16)}px)`,
                  }}
                />
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="mt-4 rounded-xl border border-dashed border-border bg-surface/60 px-4 py-8 text-center sm:mt-5 sm:py-10">
          <p className="text-sm text-muted">{emptyMessage}</p>
        </div>
      )}
    </div>
  );
}

export function FeaturedListings({
  listings,
  residentialListings,
  commercialListings,
  total,
  totalAvailable,
  active,
  badges,
}: FeaturedListingsProps) {
  const residential =
    residentialListings ??
    listings.filter(
      (l) =>
        l.typeLabel !== 'Mặt bằng' && l.property.propertyType !== PropertyType.COMMERCIAL_SPACE,
    );
  const commercial =
    commercialListings ??
    listings.filter(
      (l) =>
        l.typeLabel === 'Mặt bằng' || l.property.propertyType === PropertyType.COMMERCIAL_SPACE,
    );

  const hasAny = residential.length > 0 || commercial.length > 0;

  return (
    <div id="tin-noi-bat" className="pt-6 sm:pt-14">
      <div className="page-container">
        {active && (
          <div className="mb-5 flex flex-wrap items-center gap-2 sm:mb-7">
            {badges.map((b) => (
              <span
                key={String(b)}
                className="rounded-full bg-surface px-3 py-1.5 text-label text-navy"
              >
                {b}
              </span>
            ))}
            <Link href="/#tin-noi-bat" className="text-link px-2 py-1.5 text-label">
              <X size={13} />
              Xóa bộ lọc
            </Link>
          </div>
        )}

        <p role="status" className={active ? 'mb-4 text-label text-muted sm:mb-6' : 'sr-only'}>
          {total} tin đăng{active ? ' phù hợp' : ''}
        </p>

        {(!active || residential.length > 0) && (
          <HorizontalListingCarousel
            title="Thuê nhà ở"
            description="Phòng trọ, studio, căn hộ dịch vụ và căn hộ ghi rõ tiền thuê cùng các khoản phí cố định đã biết."
            icon={Home}
            listings={residential}
            viewAllHref="/search?types=Ph%C3%B2ng+tr%E1%BB%8D%2CStudio%2CC%C4%83n+h%E1%BB%99+d%E1%BB%8Bch+v%E1%BB%A5%2CC%C4%83n+h%E1%BB%99"
            viewAllLabel="Xem tất cả nhà ở"
            emptyMessage="Chưa có tin thuê nhà ở phù hợp với bộ lọc hiện tại."
            priorityFirstRow
          />
        )}

        {!hasAny && (
          <div className="mt-5 rounded-xl border border-dashed border-border bg-surface py-16 text-center sm:mt-7">
            <SearchX size={32} className="mx-auto text-navy" />
            <h3 className="mt-4 font-medium text-navy">Chưa tìm thấy không gian phù hợp</h3>
            <p className="mx-auto mt-2 max-w-sm px-4 text-body leading-6 text-muted">
              Thử mở rộng ngân sách hoặc chọn khu vực khác. Hiện có {totalAvailable} tin đang công
              khai.
            </p>
            <Link href="/#tin-noi-bat" className="button-outline mt-6 inline-flex">
              Xem tất cả tin đăng <ArrowRight size={15} />
            </Link>
          </div>
        )}
      </div>

      {(!active || commercial.length > 0) && (
        <section
          aria-label="Thuê mặt bằng kinh doanh"
          className="mt-8 border-t border-border bg-surface py-8 sm:mt-12 sm:py-12 lg:mt-14 lg:py-14"
        >
          <div className="page-container">
            <HorizontalListingCarousel
              title="Thuê mặt bằng kinh doanh"
              description="Mặt bằng cửa hàng, showroom, văn phòng và kiot tại vị trí thuận lợi, minh bạch diện tích và điều kiện bàn giao."
              icon={Store}
              listings={commercial}
              viewAllHref={listingSearchHref(undefined, PropertyType.COMMERCIAL_SPACE, 'Mặt bằng')}
              viewAllLabel="Xem tất cả mặt bằng"
              emptyMessage="Chưa có tin mặt bằng kinh doanh đang hiển thị."
              iconContainerClassName="bg-white text-navy shadow-xs border border-border/70"
            />
          </div>
        </section>
      )}
    </div>
  );
}

export function FeaturedListingsSkeleton() {
  return (
    <div className="pt-6 sm:pt-14" aria-label="Đang tải tin đăng">
      <div className="page-container">
        <div className="h-7 w-56 animate-pulse rounded-lg bg-surface" />
        <div className="mt-6 flex gap-3 overflow-hidden sm:mt-7 sm:gap-5 lg:gap-7">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-[240px] w-[calc(50%-24px)] shrink-0 animate-pulse rounded-2xl bg-surface sm:h-[420px] sm:w-[calc(50%-10px)] sm:rounded-xl lg:w-[calc((100%-56px)/3)]"
            />
          ))}
        </div>
      </div>

      <div className="mt-8 border-t border-border bg-surface py-8 sm:mt-12 sm:py-12 lg:mt-14 lg:py-14">
        <div className="page-container">
          <div className="h-7 w-56 animate-pulse rounded-lg bg-white" />
          <div className="mt-6 flex gap-3 overflow-hidden sm:mt-7 sm:gap-5 lg:gap-7">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-[240px] w-[calc(50%-24px)] shrink-0 animate-pulse rounded-2xl bg-white sm:h-[420px] sm:w-[calc(50%-10px)] sm:rounded-xl lg:w-[calc((100%-56px)/3)]"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
