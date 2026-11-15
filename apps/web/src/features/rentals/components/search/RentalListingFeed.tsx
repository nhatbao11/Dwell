'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { RentalListing } from '@dwell/types';
import type { RentalSearchQuery } from '../../types';
import { RENTAL_PAGE_SIZE } from '../../config/search-options';
import { RoomCard } from '../RoomCard';
import { ChevronDown, Loader2, RotateCcw } from '@/components/ui/icons';

interface RentalListingFeedProps {
  initialListings: RentalListing[];
  total: number;
  query: RentalSearchQuery;
  sortSlot?: ReactNode;
}

export function RentalListingFeed({
  initialListings,
  total,
  query,
  sortSlot,
}: RentalListingFeedProps) {
  const [listings, setListings] = useState<RentalListing[]>(initialListings);
  const [page, setPage] = useState(query.page);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [userScrolled, setUserScrolled] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const loadingRef = useRef(false);

  const startOffset = (query.page - 1) * RENTAL_PAGE_SIZE;
  const hasMore = startOffset + listings.length < total;
  const remaining = Math.max(0, total - startOffset - listings.length);

  const handleLoadMore = useCallback(async () => {
    if (loadingRef.current || !hasMore) return;
    loadingRef.current = true;
    setIsLoading(true);
    setLoadError(null);

    const nextPage = page + 1;
    const params = new URLSearchParams({
      page: String(nextPage),
      limit: String(RENTAL_PAGE_SIZE),
    });
    if (query.sort && query.sort !== 'newest') {
      params.set('sort', query.sort);
    }
    for (const name of [
      'province',
      'ward',
      'district',
      'propertyType',
      'typeLabel',
      'maxPrice',
      'minPrice',
      'minArea',
      'maxArea',
      'furnishing',
      'bedrooms',
      'availableBy',
    ] as const) {
      if (query[name] !== undefined && query[name] !== '') {
        params.set(name, String(query[name]));
      }
    }
    if (query.types.length) params.set('types', query.types.join(','));
    if (query.amenities.length) params.set('amenities', query.amenities.join(','));

    try {
      const res = await fetch(`/api/rentals?${params.toString()}`);
      if (!res.ok) throw new Error('Không thể tải thêm tin đăng.');
      const json = await res.json();
      if (!json.success || !Array.isArray(json.data)) {
        throw new Error('Dữ liệu không hợp lệ.');
      }
      setListings((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        const nextItems = (json.data as RentalListing[]).filter((item) => !seen.has(item.id));
        return [...prev, ...nextItems];
      });
      setPage(nextPage);
    } catch {
      setLoadError('Tạm thời không tải được thêm tin đăng. Vui lòng thử lại.');
    } finally {
      loadingRef.current = false;
      setIsLoading(false);
    }
  }, [hasMore, page, query]);

  useEffect(() => {
    if (userScrolled) return;
    const onScroll = () => {
      if (window.scrollY > 8) {
        setUserScrolled(true);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [userScrolled]);

  useEffect(() => {
    if (!userScrolled || !hasMore || isLoading || loadError) return;
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void handleLoadMore();
        }
      },
      { rootMargin: '480px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [userScrolled, hasMore, isLoading, loadError, handleLoadMore]);

  return (
    <>
      {/* Top Status & Sort Bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
        <p role="status" className="text-label text-muted">
          {total ? (
            <>
              <span className="sm:hidden">
                <strong className="font-semibold text-navy">{total}</strong> phòng phù hợp
              </span>
              <span className="hidden sm:inline">
                Hiển thị{' '}
                <strong className="font-medium text-navy">
                  {startOffset + 1}–{startOffset + listings.length}
                </strong>{' '}
                trong {total} tin
              </span>
            </>
          ) : (
            '0 tin phù hợp'
          )}
        </p>
        {sortSlot}
      </div>

      {/* Grid of Room Cards */}
      <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6">
        {listings.map((listing, index) => (
          <RoomCard key={listing.id} listing={listing} priority={index < 2} showAvailability />
        ))}
      </div>

      {/* Infinite Scroll Sentinel & Load More Fallback */}
      <div ref={sentinelRef} className="mt-8 flex flex-col items-center justify-center gap-3">
        {hasMore && (
          <button
            type="button"
            onClick={handleLoadMore}
            disabled={isLoading}
            className="button-outline group flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl border border-navy/20 bg-white px-6 py-3 text-sm font-semibold text-navy shadow-xs transition hover:border-navy hover:bg-surface active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-8"
          >
            {isLoading ? (
              <>
                <Loader2 size={18} className="animate-spin text-navy" />
                <span>Đang tải thêm tin...</span>
              </>
            ) : (
              <>
                <span>Xem thêm tin khác</span>
                <span className="rounded-full bg-navy/10 px-2 py-0.5 text-xs font-semibold text-navy">
                  còn {remaining} tin
                </span>
                <ChevronDown
                  size={16}
                  className="text-muted transition group-hover:translate-y-0.5"
                />
              </>
            )}
          </button>
        )}

        {loadError && (
          <div className="flex items-center gap-2 text-sm text-red-600">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={handleLoadMore}
              aria-label="Tải lại"
              title="Tải lại"
              className="inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-red-200 bg-white text-red-600 transition-colors hover:bg-red-50"
            >
              <RotateCcw size={14} />
            </button>
          </div>
        )}

        {!hasMore && total > 0 && (
          <p className="py-2 text-center text-xs text-muted">
            Bạn đã đến cuối danh sách tin phù hợp với tìm kiếm này.
          </p>
        )}
      </div>
    </>
  );
}
