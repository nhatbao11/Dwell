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
