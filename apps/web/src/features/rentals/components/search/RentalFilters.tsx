'use client';

import { useState, useEffect, useCallback, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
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

  // Listen for Escape key to close, and lock body scroll on mobile when open
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleClose();
      }
    };

    const isMobile = window.matchMedia('(max-width: 639px)').matches;
    const prevOverflow = document.body.style.overflow;
    if (isMobile) {
      document.body.style.overflow = 'hidden';
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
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
    return () => {
      window.removeEventListener('dwell:search-loading', handleSearchLoading);
    };
  }, [isOpen, handleClose]);

  const filterPanel = (
    <>
      {/* Lớp nền mờ trên di động (<640px) giúp nhận biết và chạm ra ngoài để đóng */}
      <div
        aria-hidden="true"
        onClick={handleClose}
        className={`fixed inset-0 z-[9980] bg-navy/48 backdrop-blur-[2px] transition-opacity duration-280 ease-[cubic-bezier(0.32,0.72,0,1)] sm:hidden ${
          isOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      {/* Bảng lọc: bottom sheet trên mobile (<640px), trượt mượt từ phải sang trái trên màn hình lớn (sm+) */}
      <aside
        aria-label="Bộ lọc tìm phòng nâng cao"
        aria-hidden={!isOpen}
        className={`search-filter fixed inset-x-0 bottom-0 z-[9985] max-h-[88dvh] w-full overflow-x-hidden overflow-y-auto overscroll-contain rounded-t-2xl border-t border-border bg-white px-4 pt-2.5 pb-0 shadow-[0_-14px_42px_rgba(14,33,64,0.26)] will-change-transform transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] sm:inset-x-auto sm:top-[82px] sm:right-2 sm:bottom-auto sm:z-30 sm:max-h-[calc(100vh-96px)] sm:w-[330px] sm:rounded-xl sm:border sm:px-5 sm:pt-3.5 sm:pb-5 sm:shadow-xl ${
          isOpen
            ? 'pointer-events-auto translate-y-0 opacity-100 sm:translate-x-0'
            : 'pointer-events-none translate-y-full opacity-100 sm:translate-x-[calc(100%+1.5rem)] sm:translate-y-0 sm:opacity-0'
        }`}
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-2 h-1 w-9 rounded-full bg-[#D4DAE3] sm:hidden"
        />

        {/* Header trên mobile (<640px) */}
        <div className="sticky top-0 z-10 -mx-4 mb-0.5 flex items-center justify-between border-b border-border/70 bg-white/95 px-4 pt-1 pb-2.5 backdrop-blur-xs sm:hidden">
          <span className="flex items-center gap-1.5 text-sm font-semibold text-navy">
            <SlidersHorizontal size={15} />
            Bộ lọc tìm phòng
          </span>
          <div className="flex items-center gap-1">
            <Link
              href="/search"
              scroll={false}
              onClick={() => {
                window.dispatchEvent(
                  new CustomEvent('dwell:search-loading', { detail: { loading: true } }),
                );
                handleClose();
              }}
              className="text-link flex min-h-9 items-center gap-1 px-2 text-xs text-muted"
            >
              <RotateCcw size={13} />
              Đặt lại
            </Link>
            <button
              type="button"
              onClick={handleClose}
              className="flex size-9 items-center justify-center rounded-lg text-muted transition hover:bg-surface hover:text-navy"
              aria-label="Đóng bảng lọc"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Header trên màn hình lớn (sm+): giữ chuẩn giao diện gốc */}
        <div className="mb-2 hidden items-center justify-between border-b border-border pb-2.5 sm:flex">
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
        className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-medium shadow-xs transition active:scale-[0.98] sm:h-10 sm:gap-2 sm:px-4 sm:text-sm ${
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
