import 'server-only';
import { cache } from 'react';
import { rentalProvinceBySlug } from '../utils/area-seo';
import { parseRentalSearchParams } from '../utils/search-params';
import { searchRentals } from './rentals.server';

export const getRentalProvincePage = cache(async (slug: string, page: number) => {
  const province = rentalProvinceBySlug(slug);
  if (!province) return undefined;
  const query = parseRentalSearchParams({ province: province.name, page: String(page) });
  const result = await searchRentals(query);
  if (!result.total || !result.listings.length || page > result.pageCount) return undefined;
  return { province, query, result };
});
