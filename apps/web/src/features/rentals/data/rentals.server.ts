import 'server-only';
import { cache } from 'react';
import { rentalApi as api, RentalDataError } from './rental-api.server';
export { RentalDataError } from './rental-api.server';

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

const preview = process.env.RENTALS_DATA_SOURCE === 'preview';
function queryString(query: RentalSearchQuery) {
  const params = new URLSearchParams({
    page: String(query.page),
    limit: '12',
    sort: ['price-asc', 'price-desc', 'area-desc'].includes(query.sort) ? query.sort : 'newest',
  });
  for (const name of [
    'district',
    'propertyType',
    'typeLabel',
    'maxPrice',
    'minPrice',
    'minArea',
    'maxArea',
    'furnishing',
    'bedrooms',
    'availableBy',
  ] as const)
    if (query[name] !== undefined && query[name] !== '') params.set(name, String(query[name]));
  if (query.types.length) params.set('types', query.types.join(','));
  if (query.amenities.length) params.set('amenities', query.amenities.join(','));
  return params.toString();
}
/** Explicit fixtures for admin areas whose REST modules are not implemented yet. */
export async function getRentalPreviewCatalog(limit = 50): Promise<RentalListing[]> {
  return getMockRecentRentals(limit);
}

/** Data boundary for server components.
 * Components consume the returned models; no database or backend business logic lives here.
 */
export async function searchRentals(query: RentalSearchQuery): Promise<RentalSearchResult> {
  if (preview) return searchMockRentals(query);
  const result = await api<RentalListing[]>(`?${queryString(query)}`);
  return {
    listings: result.data,
    total: result.meta?.total || 0,
    totalAvailable: result.meta?.total || 0,
    page: query.page,
    pageCount: Math.max(1, result.meta?.totalPages || 1),
  };
}

export const getRoomDetail = cache(async (id: string): Promise<RentalListingDetail | undefined> => {
  if (preview) return getMockRoomDetail(id);
  if (!/^[0-9a-f-]{36}$/i.test(id)) return undefined;
  try {
    return (await api<RentalListingDetail>(`/${id}`)).data;
  } catch (error) {
    if (error instanceof RentalDataError && error.code === 'NOT_FOUND') return undefined;
    throw error;
  }
});

export const getRecentRentals = cache(async (limit = 4): Promise<RentalListing[]> => {
  if (preview) return getMockRecentRentals(limit);
  return (await api<RentalListing[]>(`?limit=${Math.min(limit, 50)}`)).data;
});

export async function getRentalAreas(): Promise<RentalAreaSummary[]> {
  if (preview) return getMockRentalAreas();
  return (await api<RentalAreaSummary[]>('/areas')).data;
}

export async function getFeaturedRental(): Promise<RentalListing | undefined> {
  if (preview) return MOCK_RENTAL_LISTINGS[0];
  return (await getRecentRentals(1))[0];
}

export async function getRelatedRentals(room: RentalListing, limit = 3): Promise<RentalListing[]> {
  if (preview) return getMockRelatedRentals(room, limit);
  return (
    await api<RentalListing[]>(
      `?district=${encodeURIComponent(room.property.district)}&limit=${Math.min(limit + 1, 50)}`,
    )
  ).data
    .filter((r) => r.id !== room.id)
    .slice(0, limit);
}

export async function getRentalStaticParams(): Promise<{ id: string }[]> {
  return preview ? MOCK_RENTAL_LISTINGS.map((room) => ({ id: room.id })) : [];
}

/** Facet counts use the current filters, excluding the type group itself. */
export async function getRentalTypeCounts(
  query: RentalSearchQuery,
): Promise<Record<string, number>> {
  if (preview) return getMockRentalTypeCounts(query);
  return (await api<Record<string, number>>(`/facets?${queryString(query)}`)).data;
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
