'use client';

import type { ReactNode } from 'react';
import { RENTAL_SORT_OPTIONS } from '../../config/search-options';

export function SearchSort({ value, children }: { value: string; children: ReactNode }) {
  return (
    <form action="/search" method="get" className="flex flex-wrap items-center gap-2">
      {children}
      <label htmlFor="rental-sort" className="text-label text-muted">
        Sắp xếp
      </label>
      <select
        id="rental-sort"
        name="sort"
        defaultValue={value}
        key={value}
        className="filter-input w-auto"
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
      >
        {RENTAL_SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <noscript>
        <button type="submit" className="button-outline">
          Sắp xếp
        </button>
      </noscript>
    </form>
  );
}
