import { FeaturedListings } from '@/features/rentals/components/search/FeaturedListings';
import { searchRentals } from '@/features/rentals/data/rentals.server';
import type { RentalSearchParams } from '@/features/rentals/types';
import {
  getRentalSearchBadges,
  isRentalSearchActive,
  parseRentalSearchParams,
} from '@/features/rentals/utils/search-params';

/** Server container: resolve URL filters and data before rendering the list UI. */
export async function HomeRentalResults({
  searchParams,
}: {
  searchParams: Promise<RentalSearchParams>;
}) {
  const query = parseRentalSearchParams(await searchParams);
  const result = await searchRentals(query);
  return (
    <FeaturedListings
      {...result}
      active={isRentalSearchActive(query)}
      badges={getRentalSearchBadges(query)}
    />
  );
}
