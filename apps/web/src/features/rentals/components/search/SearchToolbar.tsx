'use client';

import { useState } from 'react';
import { Search } from '@/components/ui/icons';
import { RENTAL_DISTRICTS, RENTAL_TYPE_LABELS } from '../../config/search-options';
import type { RentalSearchQuery } from '../../types';
import { getSelectedRentalTypes } from '../../utils/search-params';
import { SearchQueryInputs } from './SearchQueryInputs';

export function SearchToolbar({ query }: { query: RentalSearchQuery }) {
  const selected = getSelectedRentalTypes(query);
  const [type, setType] = useState(selected.length > 1 ? 'multiple' : selected[0] || '');
  const budgets = [3000000, 5000000, 8000000, 15000000];
  if (query.maxPrice && !budgets.includes(query.maxPrice)) budgets.push(query.maxPrice);
  return (
    <form
      action="/search"
      method="get"
      aria-label="Tìm nhà cho thuê"
      className="grid grid-cols-2 gap-2.5 rounded-xl border border-border bg-white p-3 shadow-sm sm:grid-cols-2 xl:grid-cols-[1.1fr_1fr_1fr_auto]"
    >
      <SearchQueryInputs
        query={query}
        exclude={['district', 'propertyType', 'typeLabel', 'types', 'maxPrice', 'page']}
      />
      {type === 'multiple' &&
        selected.map((value) => <input key={value} type="hidden" name="types" value={value} />)}
      <div className="search-field col-span-2 sm:col-span-1">
        <label htmlFor="search-district">Địa điểm</label>
        <select id="search-district" name="district" defaultValue={query.district}>
          <option value="">TP. Hồ Chí Minh</option>
          {query.district && !RENTAL_DISTRICTS.some((d) => d === query.district) && (
            <option value={query.district}>Khu vực không có dữ liệu</option>
          )}
          {RENTAL_DISTRICTS.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
      </div>
      <div className="search-field">
        <label htmlFor="search-type">Loại hình</label>
        <select
          id="search-type"
          name={type === 'multiple' ? undefined : 'types'}
          value={type}
          onChange={(event) => setType(event.target.value)}
        >
          <option value="">Tất cả</option>
          {selected.length > 1 && (
            <option value="multiple">{selected.length} loại hình đã chọn</option>
          )}
          {RENTAL_TYPE_LABELS.map((label) => (
            <option key={label}>{label}</option>
          ))}
        </select>
      </div>
      <div className="search-field">
        <label htmlFor="search-budget">
          <span className="sm:hidden">Giá/tháng</span>
          <span className="hidden sm:inline">Tiền thuê mỗi tháng</span>
        </label>
        <select id="search-budget" name="maxPrice" defaultValue={query.maxPrice || ''}>
          <option value="">Mọi mức giá</option>
          {budgets
            .sort((a, b) => a - b)
            .map((price) => (
              <option key={price} value={price}>
                Đến {price / 1000000} triệu
              </option>
            ))}
        </select>
      </div>
      <button type="submit" className="button-primary col-span-2 sm:col-span-1 sm:min-h-16">
        <Search size={18} />
        Tìm nhà
      </button>
    </form>
  );
}
