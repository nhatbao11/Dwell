import type { Property, RentalListing } from '@dwell/types';

/** URL input is a Web concern, separate from shared REST API contracts. */
export type RentalSearchParams = Record<string, string | string[] | undefined>;

export interface RentalSearchQuery {
  province?: string;
  ward?: string;
  district: string;
  propertyType: string;
  typeLabel: string;
  maxPrice?: number;
  minPrice?: number;
  minArea?: number;
  maxArea?: number;
  types: string[];
  amenities: string[];
  furnishing: string;
  bedrooms?: number;
  availableBy: string;
  sort: string;
  page: number;
}

export interface RentalSearchResult {
  listings: RentalListing[];
  total: number;
  totalAvailable: number;
  page: number;
  pageCount: number;
}

export interface RentalAreaSummary extends Pick<Property, 'district' | 'province'> {
  listingCount: number;
}

export type ChangeAlertType = 'price_increased' | 'fee_added' | 'no_change';

export interface SavedListingItem {
  id: string;
  listing: RentalListing;
  imageUrl?: string;
  savedAt: string;
  fixedCostMonthly: number;
  costNote: string;
  hasUnknownFeeIcon?: boolean;
  changeAlert?: {
    type: ChangeAlertType;
    message: string;
  };
  defaultCompare?: boolean;
}

export interface SavedSearchItem {
  id: string;
  title: string;
  savedAt: string;
  filters: string[];
  searchHref: string;
  notificationsEnabled: boolean;
}
