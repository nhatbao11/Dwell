import type { RentalSearchParams } from '@/features/rentals/types';
import { parseRentalSearchParams } from '@/features/rentals/utils/search-params';
import { getRentalAreas, RentalDataError } from '@/features/rentals/data/rentals.server';
import { SearchFormFields } from './SearchFormFields';

export { SearchFormFields } from './SearchFormFields';

export async function SearchForm({
  searchParams,
  stickyOnScroll = false,
  mobileDropdowns = false,
}: {
  searchParams: Promise<RentalSearchParams>;
  stickyOnScroll?: boolean;
  mobileDropdowns?: boolean;
}) {
  const query = parseRentalSearchParams(await searchParams);
  let areas: { district: string; province: string }[] = [];
  try {
    areas = await getRentalAreas();
  } catch (error) {
    if (!(error instanceof RentalDataError)) throw error;
  }
  return (
    <SearchFormFields
      province={query.province}
      ward={query.ward}
      district={query.district}
      propertyType={query.propertyType}
      maxPrice={query.maxPrice ? String(query.maxPrice) : ''}
      minPrice={query.minPrice ? String(query.minPrice) : ''}
      areas={areas}
      stickyOnScroll={stickyOnScroll}
      mobileDropdowns={mobileDropdowns}
    />
  );
}
