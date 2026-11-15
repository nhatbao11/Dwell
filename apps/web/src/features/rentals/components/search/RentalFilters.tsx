'use client';

import { useState, useEffect, useCallback, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { RotateCcw, SlidersHorizontal, X } from '@/components/ui/icons';
import type { RentalSearchQuery } from '../../types';
import type { WardOption } from '../../data/administrative-units';
import { getRentalFilterChips } from '../../utils/search-params';
import { RentalFilterFields } from './RentalFilterFields';

export function RentalFilters({
  query,
  typeCounts,
  areas = [],
  initialWards = [],
  className = '',
}: {
  query: RentalSearchQuery;
  typeCounts: Record<string, number>;
  areas?: { district: string; province: string }[];
  initialWards?: WardOption[];
  mode?: 'all' | 'mobile' | 'desktop';
  className?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const portalMounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const count = getRentalFilterChips(query).length;

  const handleToggle = () => {
    setIsOpen((prev) => !prev);
  };

  const handleClose = useCallback(() => {
    setIsOpen(false);
  }, []);

  // Listen for Escape key to close, and lock body scroll on mobile after open transition starts
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleClose();
      }
    };

    const isMobile = window.matchMedia('(max-width: 639px)').matches;
    const prevOverflow = document.body.style.overflow;
    let rafId = 0;
    if (isMobile) {
      rafId = window.requestAnimationFrame(() => {
        document.body.style.overflow = 'hidden';
      });
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (isMobile) {
        document.body.style.overflow = prevOverflow;
      }
    };
  }, [isOpen, handleClose]);

  // Automatically close when filter form submits
  useEffect(() => {
    const handleSearchLoading = () => {
      if (isOpen) {
        handleClose();
      }
    };
    window.addEventListener('dwell:search-loading', handleSearchLoading);
    window.addEventListener('dwell:filter-close', handleSearchLoading);
    return () => {
      window.removeEventListener('dwell:search-loading', handleSearchLoading);
      window.removeEventListener('dwell:filter-close', handleSearchLoading);
    };
  }, [isOpen, handleClose]);

  const filterPanel = (
    <>
      {/* Lớp nền mờ trên di động (<640px) — dùng opacity thuần trên GPU compositor để đạt 120fps */}
      <div
        aria-hidden="true"
        onClick={handleClose}
        className={`fixed inset-0 z-[9980] touch-none bg-[#0E2140]/50 transition-[opacity,visibility] duration-260 ease-[cubic-bezier(0.22,1,0.36,1)] sm:hidden ${
          isOpen
            ? 'visible pointer-events-auto opacity-100 [transition-delay:0ms,0ms]'
            : 'invisible pointer-events-none opacity-0 [transition-delay:0ms,260ms]'
        }`}
      />

      {/* Bảng lọc: flex-col overflow-hidden trên mobile để GPU trượt nguyên khối mượt mà, không re-paint khi cuộn */}
      <aside
        aria-label="Bộ lọc tìm phòng nâng cao"
        aria-hidden={!isOpen}
        className={`search-filter fixed inset-x-0 bottom-0 z-[9985] flex max-h-[86dvh] w-full transform-gpu flex-col overflow-hidden rounded-t-2xl border-t border-border bg-white shadow-[0_-12px_36px_rgba(14,33,64,0.22)] transition-[transform,opacity,visibility] duration-280 ease-[cubic-bezier(0.22,1,0.36,1)] sm:inset-x-auto sm:top-[82px] sm:right-2 sm:bottom-auto sm:z-30 sm:max-h-[calc(100vh-96px)] sm:w-[340px] sm:rounded-xl sm:border sm:shadow-xl ${
          isOpen
            ? 'visible pointer-events-auto translate-y-0 opacity-100 [transition-delay:0ms,0ms,0ms] will-change-transform sm:translate-x-0'
            : 'invisible pointer-events-none translate-y-full opacity-100 [transition-delay:0ms,0ms,280ms] sm:translate-x-[calc(100%+1.5rem)] sm:translate-y-0 sm:opacity-0'
        }`}
      >
        {/* Thanh kéo + Header cố định trên mobile (<640px) */}
        <div className="shrink-0 touch-none border-b border-border/80 bg-white px-4 pt-2.5 pb-2.5 sm:hidden">
          <div aria-hidden="true" className="mx-auto mb-2 h-1 w-9 rounded-full bg-[#D4DAE3]" />
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-sm font-bold text-navy">
              <SlidersHorizontal size={15} />
              Bộ lọc tìm phòng
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('dwell:filter-reset'));
                  handleClose();
                }}
                className="text-link flex min-h-8 items-center gap-1 px-2 text-xs font-medium text-muted hover:text-navy"
              >
                <RotateCcw size={13} />
                Đặt lại
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-navy"
                aria-label="Đóng bảng lọc"
              >
                <X size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* Header cố định trên màn hình lớn (sm+) */}
        <div className="hidden shrink-0 items-center justify-between border-b border-border bg-white px-5 pt-3.5 pb-2.5 sm:flex">
          <span className="flex items-center gap-1.5 text-sm font-semibold text-navy">
            <SlidersHorizontal size={15} />
            Bộ lọc nâng cao
          </span>
          <button
            type="button"
            onClick={handleClose}
            className="flex size-7 items-center justify-center rounded-md text-muted transition hover:bg-surface hover:text-navy"
            aria-label="Đóng bảng lọc"
          >
            <X size={17} />
          </button>
        </div>

        <RentalFilterFields
          query={query}
          typeCounts={typeCounts}
          areas={areas}
          initialWards={initialWards}
          prefix="desktop"
        />
      </aside>
    </>
  );

  return (
    <>
      {/* Nút Bộ lọc */}
      <button
        type="button"
        onClick={handleToggle}
        className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-medium shadow-xs transition active:scale-[0.98] sm:h-10 sm:gap-2 sm:px-4 sm:text-sm ${
          isOpen
            ? 'border-navy bg-navy text-white hover:bg-navy/90'
            : 'border-border bg-white text-navy hover:border-[#B0B8C6] hover:bg-surface'
        } ${className}`}
        aria-label="Mở bộ lọc"
        aria-expanded={isOpen}
      >
        <SlidersHorizontal size={16} className={isOpen ? 'text-white' : 'text-navy'} />
        <span>Bộ lọc</span>
        {count > 0 && (
          <span
            className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-semibold ${
              isOpen ? 'bg-white text-navy' : 'bg-navy text-white'
            }`}
          >
            {count}
          </span>
        )}
      </button>

      {portalMounted && typeof document !== 'undefined'
        ? createPortal(filterPanel, document.body)
        : filterPanel}
    </>
  );
}
