import type { RentalListing } from "./listings";

export interface TenantSavedListing {
  id: string;
  savedAt: string;
  listing: RentalListing;
}
