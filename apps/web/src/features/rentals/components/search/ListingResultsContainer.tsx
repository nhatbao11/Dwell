'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { Loader2 } from '@/components/ui/icons';

export function ListingResultsContainer({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(false);
  const searchParams = useSearchParams();

  const searchKey = searchParams.toString();

  // Reset loading when searchParams change (server content updated)
  useEffect(() => {
    queueMicrotask(() => setIsLoading(false));
  }, [searchKey]);

  // Listen to search loading events triggered by any filter/search submit or pagination
  useEffect(() => {
    const handleLoading = (e: Event) => {
      const customEvent = e as CustomEvent<{ loading: boolean }>;
      if (customEvent.detail && typeof customEvent.detail.loading === 'boolean') {
        setIsLoading(customEvent.detail.loading);
      }
    };
    window.addEventListener('dwell:search-loading', handleLoading);
    return () => window.removeEventListener('dwell:search-loading', handleLoading);
  }, []);

  // Safety timeout: reset after 4s max so it never gets stuck
  useEffect(() => {
    if (!isLoading) return;
    const timer = setTimeout(() => setIsLoading(false), 4000);
    return () => clearTimeout(timer);
  }, [isLoading]);

  return (
    <div className="relative min-w-0">
      {/* Top progress indicator line */}
      {isLoading && (
        <div className="absolute top-0 left-0 right-0 z-30 h-1 overflow-hidden rounded-full bg-surface">
          <div className="h-full w-full origin-left animate-pulse bg-navy" />
        </div>
      )}

      {/* Prominent floating status pill */}
      {isLoading && (
        <div className="pointer-events-none absolute inset-x-0 top-12 z-20 flex justify-center">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-navy/20 bg-white/95 px-5 py-2.5 shadow-xl backdrop-blur-md">
            <Loader2 size={18} className="animate-spin text-navy" />
            <span className="text-sm font-medium text-navy">Đang cập nhật danh sách phòng...</span>
          </div>
        </div>
      )}

      {/* Listings content with smooth dimming when loading */}
      <div
        className={
          isLoading
            ? 'pointer-events-none opacity-40 transition-opacity duration-200'
            : 'transition-opacity duration-200'
        }
      >
        {children}
      </div>
    </div>
  );
}
