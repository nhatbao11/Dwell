import 'server-only';
import { MAX_SITEMAP_SHARDS, SITEMAP_PAGE_SIZE } from '@/config/seo';
import { cache } from 'react';
import { connection } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import { rentalApi as rawApi, RentalDataError } from './rental-api.server';
export { RentalDataError } from './rental-api.server';

async function api<T>(path: string) {
  await connection();
  return rawApi<T>(path);
}

import type { RentalListing, RentalListingDetail } from '@dwell/types';
import type { RentalAreaSummary, RentalSearchQuery, RentalSearchResult } from '../types';
import { findProvince, type WardOption } from './administrative-units';
import { RENTAL_PAGE_SIZE } from '../config/search-options';
import { MOCK_RENTAL_LISTINGS } from '../mocks/rental-listings';
import { getMockRoomDetail } from '../mocks/room-details';
import { searchableArea } from '@/lib/location-label';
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
    limit: String(RENTAL_PAGE_SIZE),
    sort: ['price-asc', 'price-desc', 'area-desc'].includes(query.sort) ? query.sort : 'newest',
  });
  for (const name of [
    'q',
    'province',
    'ward',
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

let cachedAdminWards: { code: string; name: string; provinceCode: string }[] | null = null;

function loadAllAdminWards(): { code: string; name: string; provinceCode: string }[] {
  if (cachedAdminWards) return cachedAdminWards;
  try {
    const filePath = path.join(process.cwd(), 'src/assets/vietnam-administrative-units.json');
    if (fs.existsSync(filePath)) {
      const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      cachedAdminWards = Array.isArray(data.wards) ? data.wards : [];
      return cachedAdminWards!;
    }
  } catch {
    // fallback
  }
  return [];
}

export const getAdministrativeWards = cache(
  async (provinceNameOrCode: string): Promise<WardOption[]> => {
    if (!provinceNameOrCode) return [];
    const prov = findProvince(provinceNameOrCode);
    if (!prov) return [];
    return loadAllAdminWards()
      .filter((w) => w.provinceCode === prov.code)
      .map((w) => ({
        code: w.code,
        name: w.name,
        provinceCode: w.provinceCode,
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  },
);
/** Explicit fixtures for admin areas whose REST modules are not implemented yet. */
export async function getRentalPreviewCatalog(limit = 50): Promise<RentalListing[]> {
  return getMockRecentRentals(limit);
}

/** Data boundary for server components.
 * Components consume the returned models; no database or backend business logic lives here.
 */
const searchApiRentals = cache((query: string) => api<RentalListing[]>(`?${query}`));
export const searchRentals = cache(
  async (query: RentalSearchQuery): Promise<RentalSearchResult> => {
    if (preview) return searchMockRentals(query);
    const result = await searchApiRentals(queryString(query));
    return {
      listings: result.data,
      total: result.meta?.total || 0,
      totalAvailable: result.meta?.total || 0,
      page: query.page,
      pageCount: Math.max(1, result.meta?.totalPages || 1),
    };
  },
);

export const getRoomDetail = cache(async (id: string): Promise<RentalListingDetail | undefined> => {
  if (preview) return getMockRoomDetail(id);
  if (!/^(?:LST\d{3,}|[0-9a-f-]{36})$/i.test(id)) return undefined;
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

export const getRentalAreas = cache(async (): Promise<RentalAreaSummary[]> => {
  if (preview) return getMockRentalAreas();
  return (await api<RentalAreaSummary[]>('/areas')).data;
});

export async function getFeaturedRental(): Promise<RentalListing | undefined> {
  if (preview) return MOCK_RENTAL_LISTINGS[0];
  return (await getRecentRentals(1))[0];
}

export async function getRelatedRentals(room: RentalListing, limit = 3): Promise<RentalListing[]> {
  if (preview) return getMockRelatedRentals(room, limit);
  return (
    await api<RentalListing[]>(
      `?district=${encodeURIComponent(searchableArea(room.property))}&limit=${Math.min(limit + 1, 50)}`,
    )
  ).data
    .filter((r) => r.id !== room.id)
    .slice(0, limit);
}

export async function getRentalStaticParams(): Promise<{ id: string }[]> {
  return preview ? MOCK_RENTAL_LISTINGS.map((room) => ({ id: room.id })) : [];
}

/** Facet counts use the current filters, excluding the type group itself. */
export const getRentalTypeCounts = cache(
  async (query: RentalSearchQuery): Promise<Record<string, number>> => {
    if (preview) return getMockRentalTypeCounts(query);
    return (await api<Record<string, number>>(`/facets?${queryString(query)}`)).data;
  },
);

/** Small bounded preview catalogue; an API-backed app will fetch saved IDs with pagination. */
export async function getSavedRentalCatalog(): Promise<import('../types').SavedListingItem[]> {
  return MOCK_RENTAL_LISTINGS.map((listing) => {
    return {
      id: listing.id,
      listing,
      imageUrl: listing.image.src,
      savedAt: '',
      fixedCostMonthly:
        listing.basePriceMonthly === null
          ? null
          : listing.basePriceMonthly +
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

/** Bounded public summaries for sitemap shards; never enumerate private or demo listings. */
export async function getRentalSitemapPage(page = 1) {
  const result = await api<RentalListing[]>(`?page=${page}&limit=${SITEMAP_PAGE_SIZE}&sort=newest`);
  if (
    !Array.isArray(result.data) ||
    result.data.length > SITEMAP_PAGE_SIZE ||
    !result.meta ||
    !Number.isSafeInteger(result.meta.totalPages) ||
    result.meta.totalPages < 0 ||
    result.meta.totalPages > MAX_SITEMAP_SHARDS ||
    result.data.some((room) => !room || typeof room.id !== 'string' || !room.id)
  )
    throw new RentalDataError('INVALID_RESPONSE');
  return { data: result.data, meta: result.meta };
}
