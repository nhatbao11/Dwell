'use client';

import { useRouter } from 'next/navigation';
import { useTransition, type ReactNode } from 'react';
import { RENTAL_SORT_OPTIONS } from '../../config/search-options';
import { SearchableSelect } from './SearchableSelect';

export function SearchSort({ value, children }: { value: string; children: ReactNode }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleSortChange(newSort: string) {
    if (newSort === value) return;
    const form = document.getElementById('search-sort-form') as HTMLFormElement | null;
    const params = new URLSearchParams();
    if (form) {
      const formData = new FormData(form);
      for (const [key, val] of formData.entries()) {
        if (typeof val === 'string' && val.trim() && key !== 'sort') {
          params.set(key, val.trim());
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
      <span className="text-xs font-medium text-muted whitespace-nowrap">
        Sắp xếp:
      </span>
      <div className="w-[155px] sm:w-[168px]">
        <SearchableSelect
          name="sort"
          value={value}
          options={RENTAL_SORT_OPTIONS}
          searchable={false}
          variant="compact"
          disabled={isPending}
          onChange={handleSortChange}
        />
      </div>
      <noscript>
        <button type="submit" className="button-outline">
          Sắp xếp
        </button>
      </noscript>
    </form>
  );
}
