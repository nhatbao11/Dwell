import 'server-only';

import type { RentalListing, RentalListingDetail } from '@dwell/types';
import type { RentalAreaSummary, RentalSearchQuery, RentalSearchResult } from '../types';
import { MOCK_RENTAL_LISTINGS } from '../mocks/rental-listings';
import { getMockRoomDetail } from '../mocks/room-details';
import {
  getMockRecentRentals,
  getMockRelatedRentals,
  getMockRentalAreas,
  searchMockRentals,
  getMockRentalTypeCounts,
} from '../mocks/rental-source';

/** Data boundary for server components. Replace mock calls here with REST calls later.
 * Components consume the returned models; no database or backend business logic lives here.
 */
export async function searchRentals(query: RentalSearchQuery): Promise<RentalSearchResult> {
  return searchMockRentals(query);
}

export async function getRoomDetail(id: string): Promise<RentalListingDetail | undefined> {
  return getMockRoomDetail(id);
}

export async function getRecentRentals(limit = 4): Promise<RentalListing[]> {
  return getMockRecentRentals(limit);
}

export async function getRentalAreas(): Promise<RentalAreaSummary[]> {
  return getMockRentalAreas();
}

export async function getFeaturedRental(): Promise<RentalListing | undefined> {
  return MOCK_RENTAL_LISTINGS[0];
}

export async function getRelatedRentals(room: RentalListing, limit = 3): Promise<RentalListing[]> {
  return getMockRelatedRentals(room, limit);
}

export async function getRentalStaticParams(): Promise<{ id: string }[]> {
  return MOCK_RENTAL_LISTINGS.map((room) => ({ id: room.id }));
}

/** Facet counts use the current filters, excluding the type group itself. */
export async function getRentalTypeCounts(
  query: RentalSearchQuery,
): Promise<Record<string, number>> {
  return getMockRentalTypeCounts(query);
}

export async function getSavedRentals(): Promise<import('../types').SavedListingItem[]> {
  const { MOCK_SAVED_LISTINGS } = await import('../mocks/saved-items');
  return MOCK_SAVED_LISTINGS;
}

export async function getSavedSearches(): Promise<import('../types').SavedSearchItem[]> {
  const { MOCK_SAVED_SEARCHES } = await import('../mocks/saved-items');
  return MOCK_SAVED_SEARCHES;
}

/** Small bounded preview catalogue; an API-backed app will fetch saved IDs with pagination. */
export async function getSavedRentalCatalog(): Promise<import('../types').SavedListingItem[]> {
  const saved = await getSavedRentals();
  return MOCK_RENTAL_LISTINGS.map((listing) => {
    const preset = saved.find((item) => item.id === listing.id);
    return {
      ...preset,
      id: listing.id,
      listing,
      imageUrl: listing.image.src,
      savedAt: preset?.savedAt || '',
      fixedCostMonthly:
        listing.basePriceMonthly +
        listing.fees.reduce((sum, f) => sum + (f.kind === 'FIXED' ? f.amount : 0), 0),
      costNote: listing.costNote,
    };
  });
}

export async function getWorkplaceSearchPreview(): Promise<
  import('../workplace/types').WorkplacePreview
> {
  const { WORKPLACE_LOCATIONS, WORKPLACE_FACTS } = await import('../mocks/workplace');
  return {
    locations: WORKPLACE_LOCATIONS,
    rooms: WORKPLACE_FACTS.flatMap((facts) => {
      const listing = MOCK_RENTAL_LISTINGS.find((l) => l.id === facts.roomId);
      return listing ? [{ listing, facts }] : [];
    }),
  };
}
