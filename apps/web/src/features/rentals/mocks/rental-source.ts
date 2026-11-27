import 'server-only';

import type { RentalListing } from '@dwell/types';
import { getMockBedroomCount, getMockRoomDetail } from './room-details';
import {
  DEFAULT_RENTAL_AREAS,
  RENTAL_PAGE_SIZE,
  RENTAL_TYPE_LABELS,
} from '../config/search-options';
import type { RentalAreaSummary, RentalSearchQuery, RentalSearchResult } from '../types';
import { MOCK_RENTAL_LISTINGS } from './rental-listings';

/** Temporary mock search; real search/ranking will belong to the REST API. */
export function searchMockRentals(query: RentalSearchQuery): RentalSearchResult {
  const rawQ = (query.q || '').trim().replace(/^#/, '').toLowerCase();
  const listings = MOCK_RENTAL_LISTINGS.filter((listing) => {
    const detail = getMockRoomDetail(listing.id);
    const amenities = [...listing.amenities, ...(detail?.additionalAmenities || [])];
    // Only explicit fixture facts are available; a loft is not a separate bedroom.
    const bedrooms = getMockBedroomCount(listing.id);
    const furnishing =
      detail?.furnishingDescription === 'Cơ bản' ||
      detail?.furnishingDescription === 'Nội thất cơ bản'
        ? 'basic'
        : detail?.furnishingDescription === 'Đầy đủ nội thất' ||
            detail?.furnishingDescription === 'Đầy đủ'
          ? 'full'
          : detail?.furnishingDescription === 'Không nội thất'
            ? 'none'
            : null;
    return (
      (!rawQ ||
        listing.id.toLowerCase().includes(rawQ) ||
        listing.title.toLowerCase().includes(rawQ) ||
        (listing.property.addressLine || '').toLowerCase().includes(rawQ) ||
        (listing.property.ward || '').toLowerCase().includes(rawQ) ||
        (listing.property.district || '').toLowerCase().includes(rawQ)) &&
      (!query.province ||
        listing.property.province === query.province ||
        listing.property.province.toLowerCase().includes(query.province.toLowerCase())) &&
      (!query.ward ||
        listing.property.ward === query.ward ||
        listing.property.ward.toLowerCase().includes(query.ward.toLowerCase()) ||
        listing.property.district === query.ward ||
        listing.property.district.toLowerCase().includes(query.ward.toLowerCase())) &&
      (!query.district ||
        listing.property.district === query.district ||
        listing.property.province === query.district ||
        listing.property.ward === query.district) &&
      (!query.propertyType || listing.property.propertyType === query.propertyType) &&
      (!query.typeLabel || listing.typeLabel === query.typeLabel) &&
      (!query.types.length || query.types.includes(listing.typeLabel)) &&
      (!query.minPrice ||
        (listing.basePriceMonthly !== null && listing.basePriceMonthly >= query.minPrice)) &&
      (!query.maxPrice ||
        (listing.basePriceMonthly !== null && listing.basePriceMonthly <= query.maxPrice)) &&
      (!query.minArea || listing.areaSqm >= query.minArea) &&
      (!query.maxArea || listing.areaSqm <= query.maxArea) &&
      (!query.furnishing || furnishing === query.furnishing) &&
      query.amenities.every((value) => amenities.includes(value)) &&
      (!query.bedrooms ||
        (bedrooms !== null &&
          (query.bedrooms === 3 ? bedrooms >= 3 : bedrooms === query.bedrooms))) &&
      (!query.availableBy ||
        (listing.availableFrom !== null && listing.availableFrom <= query.availableBy))
    );
  }).sort((a, b) => {
    if (query.sort === 'price-asc')
      return (a.basePriceMonthly ?? Infinity) - (b.basePriceMonthly ?? Infinity);
    if (query.sort === 'price-desc')
      return (b.basePriceMonthly ?? -Infinity) - (a.basePriceMonthly ?? -Infinity);
    if (query.sort === 'area-desc') return b.areaSqm - a.areaSqm;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
  const pageCount = Math.max(1, Math.ceil(listings.length / RENTAL_PAGE_SIZE));
  const page = Math.min(query.page, pageCount);
  return {
    listings: listings.slice((page - 1) * RENTAL_PAGE_SIZE, page * RENTAL_PAGE_SIZE),
    total: listings.length,
    totalAvailable: MOCK_RENTAL_LISTINGS.length,
    page,
    pageCount,
  };
}

export function getMockRecentRentals(limit: number): RentalListing[] {
  return [...MOCK_RENTAL_LISTINGS]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, limit);
}

export function getMockRentalAreas(): RentalAreaSummary[] {
  const counts = new Map<string, RentalAreaSummary>();
  for (const listing of MOCK_RENTAL_LISTINGS) {
    const district =
      listing.property.district || listing.property.ward || listing.property.province;
    const province = listing.property.province || 'TP. Hồ Chí Minh';
    if (!district) continue;
    const key = `${province}::${district}`;
    const existing = counts.get(key);
    if (existing) {
      existing.listingCount += 1;
    } else {
      counts.set(key, { district, province, listingCount: 1 });
    }
  }
  for (const fallback of DEFAULT_RENTAL_AREAS) {
    const key = `${fallback.province}::${fallback.district}`;
    if (!counts.has(key)) {
      counts.set(key, {
        district: fallback.district,
        province: fallback.province,
        listingCount: 0,
      });
    }
  }
  return [...counts.values()].sort(
    (a, b) => b.listingCount - a.listingCount || a.district.localeCompare(b.district, 'vi'),
  );
}

export function getMockRelatedRentals(room: RentalListing, limit: number): RentalListing[] {
  const score = (listing: RentalListing) =>
    (listing.property.district === room.property.district ? 2 : 0) +
    (listing.property.propertyType === room.property.propertyType ? 1 : 0);
  return MOCK_RENTAL_LISTINGS.filter((listing) => listing.id !== room.id)
    .sort(
      (a, b) =>
        score(b) - score(a) ||
        Math.abs((a.basePriceMonthly ?? 0) - (room.basePriceMonthly ?? 0)) -
          Math.abs((b.basePriceMonthly ?? 0) - (room.basePriceMonthly ?? 0)),
    )
    .slice(0, limit);
}

export function getMockRentalTypeCounts(query: RentalSearchQuery): Record<string, number> {
  return Object.fromEntries(
    RENTAL_TYPE_LABELS.map((type) => [
      type,
      searchMockRentals({ ...query, propertyType: '', typeLabel: '', types: [type], page: 1 })
        .total,
    ]),
  );
}
