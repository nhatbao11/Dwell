'use client';

import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { SlidersHorizontal, X } from '@/components/ui/icons';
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
  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  const count = getRentalFilterChips(query).length;

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleOpen = () => {
    setIsOpen(true);
    setTimeout(() => {
      setIsVisible(true);
    }, 20);
  };

  const handleClose = useCallback(() => {
    setIsVisible(false);
    setTimeout(() => {
      setIsOpen(false);
    }, 300);
  }, []);

  // Lock body scroll and listen for Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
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
      <button
        type="button"
        onClick={handleOpen}
        className={`inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-white px-3.5 text-sm font-medium text-navy shadow-xs transition hover:border-[#B0B8C6] hover:bg-surface active:scale-[0.98] ${className}`}
        aria-label="Mở bộ lọc nâng cao"
        aria-expanded={isOpen}
      >
        <SlidersHorizontal size={16} className="text-navy" />
        <span>Bộ lọc nâng cao</span>
        {count > 0 && (
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-navy px-1.5 text-xs font-semibold text-white">
            {count}
          </span>
        )}
      </button>

      {mounted &&
        isOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Bộ lọc nâng cao"
            className="fixed inset-0 z-[9999] overflow-hidden"
          >
            {/* Backdrop */}
            <div
              onClick={handleClose}
              className={`fixed inset-0 bg-navy/40 backdrop-blur-xs transition-opacity duration-300 ease-out ${
                isVisible ? 'opacity-100' : 'opacity-0'
              }`}
              aria-hidden="true"
            />

            {/* Sliding panel from right to left */}
            <div className="fixed inset-y-0 right-0 flex max-w-full pl-6 sm:pl-10">
              <div
                className={`flex w-screen max-w-md flex-col bg-white shadow-2xl transition-transform duration-300 ease-in-out ${
                  isVisible ? 'translate-x-0' : 'translate-x-full'
                }`}
              >
                {/* Header */}
                <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-5 sm:px-6">
                  <div className="flex items-center gap-2.5">
                    <div className="flex size-8 items-center justify-center rounded-lg bg-surface text-navy">
                      <SlidersHorizontal size={17} />
                    </div>
                    <div>
                      <h2 className="text-base font-semibold text-navy">Bộ lọc nâng cao</h2>
                      {count > 0 && (
                        <p className="text-caption text-muted">{count} tiêu chí đang áp dụng</p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="flex size-8 items-center justify-center rounded-lg text-muted transition hover:bg-surface hover:text-navy"
                    aria-label="Đóng bộ lọc"
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* Scrollable Form Body */}
                <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
                  <RentalFilterFields
                    query={query}
                    typeCounts={typeCounts}
                    areas={areas}
                    initialWards={initialWards}
                    prefix="drawer"
                  />
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
