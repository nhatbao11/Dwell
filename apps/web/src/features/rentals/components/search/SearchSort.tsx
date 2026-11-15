'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useTransition, type ReactNode } from 'react';
import { RENTAL_SORT_OPTIONS } from '../../config/search-options';
import { Check, ChevronDown } from '@/components/ui/icons';

export function SearchSort({ value, children }: { value: string; children: ReactNode }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const dropdownRef = useRef<HTMLDetailsElement>(null);
  const selected = RENTAL_SORT_OPTIONS.find((option) => option.value === value);

  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !dropdownRef.current?.contains(event.target)) {
        dropdownRef.current?.removeAttribute('open');
      }
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, []);

  function handleSortChange(newSort: string) {
    if (newSort === value) return;
    const form = document.getElementById('search-sort-form') as HTMLFormElement | null;
    const params = new URLSearchParams();
    if (form) {
      const formData = new FormData(form);
      for (const [key, val] of formData.entries()) {
        if (typeof val === 'string' && val.trim() && key !== 'sort') {
          params.append(key, val.trim());
        }
      }
    }
    params.set('sort', newSort);
    const targetUrl = `/search${params.toString() ? `?${params.toString()}` : ''}`;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('dwell:search-loading', { detail: { loading: true } }));
    }
    startTransition(() => {
      router.push(targetUrl, { scroll: false });
    });
  }

  return (
    <form
      id="search-sort-form"
      action="/search"
      method="get"
      className="flex items-center gap-2"
      onSubmit={(e) => e.preventDefault()}
    >
      {children}
      <input type="hidden" name="sort" value={value} />
      <span className="text-xs font-medium whitespace-nowrap text-muted">Sắp xếp:</span>
      <details
        ref={dropdownRef}
        className="group relative w-[155px] shrink-0 sm:w-[168px]"
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            dropdownRef.current?.removeAttribute('open');
            dropdownRef.current?.querySelector('summary')?.focus();
          }
        }}
      >
        <summary
          aria-label={`Sắp xếp: ${selected?.label || 'Chọn thứ tự'}`}
          className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 rounded-lg border border-border bg-white px-3 text-xs font-medium text-navy [&::-webkit-details-marker]:hidden"
        >
          <span>{selected?.label || 'Chọn thứ tự'}</span>
          <ChevronDown size={14} className="shrink-0 transition-transform group-open:rotate-180" />
        </summary>
        <div
          role="group"
          aria-label="Thứ tự sắp xếp"
          className="absolute top-[calc(100%+0.375rem)] right-0 z-30 w-48 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-white p-1 shadow-lg"
        >
          {RENTAL_SORT_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              disabled={isPending}
              aria-pressed={option.value === value}
              className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm text-navy hover:bg-surface aria-pressed:bg-surface aria-pressed:font-semibold disabled:opacity-60"
              onClick={() => {
                dropdownRef.current?.removeAttribute('open');
                dropdownRef.current?.querySelector('summary')?.focus();
                handleSortChange(option.value);
              }}
            >
              {option.label}
              {option.value === value && <Check size={15} className="shrink-0" />}
            </button>
          ))}
        </div>
      </details>
      <noscript>
        <button type="submit" className="button-outline">
          Sắp xếp
        </button>
      </noscript>
    </form>
  );
}
