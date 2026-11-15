'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, SearchX, X } from '@/components/ui/icons';
import type { RentalListing } from '@dwell/types';
import { RoomCard } from '@/features/rentals/components/RoomCard';
import { SectionHeading } from '@/components/ui/SectionHeading';

interface FeaturedListingsProps {
  listings: RentalListing[];
  total: number;
  totalAvailable: number;
  active: boolean;
  badges: string[];
}

export function FeaturedListings({
  listings,
  total,
  totalAvailable,
  active,
  badges,
}: FeaturedListingsProps) {
  const [activePage, setActivePage] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const gestureRef = useRef<{
    startX: number;
    startY: number;
    lastDx: number;
    locked: 'x' | 'y' | null;
    moved: boolean;
  } | null>(null);
  const wheelCooldownRef = useRef(0);

  const mobileListings = listings.slice(0, 8);
  const pages: RentalListing[][] = [];
  for (let i = 0; i < mobileListings.length; i += 4) {
    pages.push(mobileListings.slice(i, i + 4));
  }
  const pageCount = pages.length;
  const safeActivePage = pageCount > 0 ? Math.min(activePage, pageCount - 1) : 0;

  const beginSwipe = (clientX: number, clientY: number) => {
    if (pageCount <= 1) return;
    gestureRef.current = {
      startX: clientX,
      startY: clientY,
      lastDx: 0,
      locked: null,
      moved: false,
    };
    setIsDragging(true);
  };

  const moveSwipe = (clientX: number, clientY: number) => {
    const g = gestureRef.current;
    if (!g || pageCount <= 1) return;
    const dx = clientX - g.startX;
    const dy = clientY - g.startY;

    if (!g.locked) {
      if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
      g.locked = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
    }
    if (g.locked === 'x') {
      if (Math.abs(dx) > 8) g.moved = true;
      g.lastDx = dx;
      const atEdge =
        (safeActivePage === 0 && dx > 0) || (safeActivePage === pageCount - 1 && dx < 0);
      setDragOffset(atEdge ? dx * 0.28 : dx);
    }
  };

  const endSwipe = () => {
    const g = gestureRef.current;
    if (!g) return;
    const dx = g.lastDx;
    const wasHorizontal = g.locked === 'x';
    setIsDragging(false);
    setDragOffset(0);
    if (wasHorizontal) {
      if (dx <= -32 && safeActivePage < pageCount - 1) {
        setActivePage(safeActivePage + 1);
      } else if (dx >= 32 && safeActivePage > 0) {
        setActivePage(safeActivePage - 1);
      }
    }
    window.setTimeout(() => {
      gestureRef.current = null;
    }, 0);
  };

  useEffect(() => {
    if (pageCount <= 1 || isDragging) return;
    if (typeof window !== 'undefined' && window.matchMedia('(min-width: 640px)').matches) return;
    const timer = window.setInterval(() => {
      setActivePage((prev) => (prev + 1) % pageCount);
    }, 10_000);
    return () => window.clearInterval(timer);
  }, [pageCount, isDragging, safeActivePage]);
  return (
    <section id="tin-noi-bat" className="page-container pt-6 sm:pt-14">
      <div className="flex items-center justify-between gap-3 md:items-end md:gap-8">
        <div className="min-w-0">
          <h2 className="section-title">{active ? 'Kết quả tìm nhà' : 'Tin đăng nổi bật'}</h2>
          <p className="mt-2 hidden max-w-[560px] text-body leading-relaxed text-muted sm:block">
            Mỗi thẻ ghi tiền thuê và phần phí định kỳ đã biết, để bạn so sánh trước khi liên hệ chủ
            nhà.
          </p>
        </div>
        <div className="shrink-0 text-label font-medium text-navy">
          <Link href="/search" className="text-link">
            <span className="sm:hidden">Xem thêm</span>
            <span className="hidden sm:inline">Xem tất cả tin đăng</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
      {active && (
        <div className="mt-4 flex flex-wrap items-center gap-2 sm:mt-6">
          {badges.map((b) => (
            <span
              key={String(b)}
              className="rounded-full bg-surface px-3 py-2 text-label text-navy"
            >
              {b}
            </span>
          ))}
          <Link href="/#tin-noi-bat" className="text-link px-2 py-2 text-label">
            <X size={13} />
            Xóa bộ lọc
          </Link>
        </div>
      )}
      <p role="status" className={active ? 'mt-3 text-label text-muted sm:mt-4' : 'sr-only'}>
        {total} tin đăng{active ? ' phù hợp' : ''}
      </p>
      {listings.length ? (
        <>
          <div className="mt-3.5 overflow-hidden sm:hidden">
            <div
              onTouchStart={(e) => {
                const touch = e.touches[0];
                beginSwipe(touch.clientX, touch.clientY);
              }}
              onTouchMove={(e) => {
                const touch = e.touches[0];
                moveSwipe(touch.clientX, touch.clientY);
              }}
              onTouchEnd={endSwipe}
              onTouchCancel={endSwipe}
              onMouseDown={(e) => {
                if (e.button !== 0) return;
                beginSwipe(e.clientX, e.clientY);
              }}
              onMouseMove={(e) => {
                if (!isDragging) return;
                moveSwipe(e.clientX, e.clientY);
              }}
              onMouseUp={endSwipe}
              onMouseLeave={() => {
                if (isDragging) endSwipe();
              }}
              onDragStart={(e) => e.preventDefault()}
              onClickCapture={(e) => {
                if (gestureRef.current?.moved) {
                  e.preventDefault();
                  e.stopPropagation();
                }
              }}
              onWheel={(e) => {
                if (pageCount <= 1) return;
                if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 22) {
                  const now = Date.now();
                  if (now - wheelCooldownRef.current < 450) return;
                  wheelCooldownRef.current = now;
                  if (e.deltaX > 0 && safeActivePage < pageCount - 1) {
                    setActivePage(safeActivePage + 1);
                  } else if (e.deltaX < 0 && safeActivePage > 0) {
                    setActivePage(safeActivePage - 1);
                  }
                }
              }}
              style={{
                transform: `translate3d(calc(-${safeActivePage * 100}% - ${safeActivePage * 12}px + ${dragOffset}px), 0, 0)`,
                transition: isDragging ? 'none' : 'transform 560ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className="flex w-full cursor-grab items-start gap-3 pb-1 touch-pan-y select-none active:cursor-grabbing will-change-transform"
            >
              {pages.map((group, pageIdx) => (
                <div
                  key={pageIdx}
                  className="grid w-full min-w-full shrink-0 basis-full grid-cols-2 gap-x-3 gap-y-4"
                >
                  {group.map((listing, idx) => (
                    <RoomCard
                      key={listing.id}
                      listing={listing}
                      priority={pageIdx === 0 && idx < 4}
                      showAvailability
                    />
                  ))}
                </div>
              ))}
            </div>
            {pageCount > 1 && (
              <div
                className="mt-3.5 flex items-center justify-center gap-1"
                role="group"
                aria-label="Trang tin nổi bật"
              >
                {pages.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Trang ${idx + 1}`}
                    aria-current={safeActivePage === idx ? 'true' : undefined}
                    onClick={() => {
                      setDragOffset(0);
                      setActivePage(idx);
                    }}
                    className="inline-flex items-center justify-center p-1"
                  >
                    <span
                      className={`rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        safeActivePage === idx
                          ? 'h-2.5 w-7 bg-navy shadow-2xs'
                          : 'size-2.5 bg-[#B8C4D4] hover:bg-navy/50'
                      }`}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="mt-7 hidden grid-cols-2 gap-5 sm:grid lg:grid-cols-3 lg:gap-7">
            {listings.slice(0, 6).map((listing, i) => (
              <RoomCard key={listing.id} listing={listing} priority={i < 3} showAvailability />
            ))}
          </div>
        </>
      ) : (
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
    </section>
  );
}

export function FeaturedListingsSkeleton() {
  return (
    <section className="page-container pt-10 sm:pt-14" aria-label="Đang tải tin đăng">
      <SectionHeading title="Tin đăng nổi bật" />
      <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
        {[1, 2, 3].map((n) => (
          <div key={n} className="h-[420px] animate-pulse rounded-xl bg-surface" />
        ))}
      </div>
    </section>
  );
}
