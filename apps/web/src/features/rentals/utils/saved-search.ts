import type { CreateTenantSavedSearch } from '@dwell/types';
import type { RentalSearchParams } from '../types';
import { getRentalSearchBadges, parseRentalSearchParams } from './search-params';

function searchParamsRecord(params: URLSearchParams): RentalSearchParams {
  const result: RentalSearchParams = {};
  for (const key of new Set(params.keys())) {
    const values = params.getAll(key);
    result[key] = values.length > 1 ? values : values[0];
  }
  return result;
}

export function normalizeSearchHref(href: string, origin = 'http://localhost'): string {
  const url = new URL(href, origin);
  const params = new URLSearchParams();
  const keys = [...new Set(url.searchParams.keys())].sort();
  for (const key of keys) {
    const values = url.searchParams.getAll(key).sort();
    for (const value of values) {
      if (value !== '') params.append(key, value);
    }
  }
  const query = params.toString();
  return `${url.pathname}${query ? `?${query}` : ''}`;
}

export function savedSearchInput(href: string, origin: string): CreateTenantSavedSearch {
  const url = new URL(href, origin);
  const query = parseRentalSearchParams(searchParamsRecord(url.searchParams));
  return {
    title: query.district ? `Tìm nhà tại ${query.district}` : 'Tìm nhà theo bộ lọc đã chọn',
    filters: getRentalSearchBadges(query),
    searchHref: normalizeSearchHref(href, origin),
  };
}
