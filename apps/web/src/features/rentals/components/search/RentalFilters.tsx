'use client';

import { useState, useEffect, useCallback, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { SlidersHorizontal, X } from '@/components/ui/icons';
import type { RentalSearchQuery } from '../../types';
import type { WardOption } from '../../data/administrative-units';
import { getRentalFilterChips } from '../../utils/search-params';
import { RentalFilterFields } from './RentalFilterFields';

const emptySubscribe = () => () => {};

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
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const [isOpen, setIsOpen] = useState(false);
  const count = getRentalFilterChips(query).length;

  const handleToggle = () => {
    setIsOpen((prev) => !prev);
  };

  const handleClose = useCallback(() => {
    setIsOpen(false);
  }, []);

  // Listen for Escape key to close
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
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

  return (
    <>
      {/* Nút Bộ lọc nâng cao */}
      <button
        type="button"
        onClick={handleToggle}
        className={`inline-flex h-10 items-center gap-2 rounded-lg border px-3.5 text-sm font-medium shadow-xs transition active:scale-[0.98] ${
          isOpen
            ? 'border-navy bg-navy text-white hover:bg-navy/90'
            : 'border-border bg-white text-navy hover:border-[#B0B8C6] hover:bg-surface'
        } ${className}`}
        aria-label="Mở bộ lọc nâng cao"
        aria-expanded={isOpen}
      >
        <SlidersHorizontal size={16} className={isOpen ? 'text-white' : 'text-navy'} />
        <span>Bộ lọc nâng cao</span>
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

      {/* Bảng lọc trượt từ phải sang trái, giữ nguyên kích thước w-[340px] ban đầu, KHÔNG làm mờ nền */}
      {mounted &&
        createPortal(
          <aside
            aria-label="Bộ lọc tìm phòng nâng cao"
            className={`search-filter fixed right-3 sm:right-5 top-[76px] sm:top-[82px] z-30 w-[calc(100vw-1.5rem)] sm:w-[340px] max-h-[calc(100vh-96px)] overflow-y-auto rounded-xl border border-border bg-white px-5 pt-3.5 pb-5 shadow-xl transition-all duration-300 ease-in-out ${
              isOpen
                ? 'translate-x-0 opacity-100 pointer-events-auto'
                : 'translate-x-[calc(100%+3rem)] opacity-0 pointer-events-none'
            }`}
          >
            {/* Nút X đóng góc trên */}
            <div className="mb-2 flex items-center justify-between border-b border-border pb-2.5">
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
          </aside>,
          document.body,
        )}
    </>
  );
}
