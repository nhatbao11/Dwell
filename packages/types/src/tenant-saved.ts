import type { RentalListing } from "./listings";

export interface TenantSavedListing {
  id: string;
  savedAt: string;
  listing: RentalListing;
}

export interface TenantSavedSearch {
  id: string;
  title: string;
  savedAt: string;
  filters: string[];
  searchHref: string;
  notificationsEnabled: boolean;
}

export interface CreateTenantSavedSearch {
  title: string;
  filters: string[];
  searchHref: string;
}
