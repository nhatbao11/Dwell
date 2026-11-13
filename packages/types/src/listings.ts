import type { Property, Room } from './models';

/** Public listing summary; excludes private tenant and landlord information. */
export interface RentalListing extends Pick<Room, 'id' | 'areaSqm' | 'basePriceMonthly' | 'maxTenants' | 'amenities'> {
  depositAmount: number | null;
  title: string;
  property: Pick<Property, 'propertyType' | 'province' | 'district' | 'ward'>;
  typeLabel: string;
  image: RentalListingImage;
  fees: RentalFee[];
  costNote: string;
  fixedCostBasis?: string;
  availableFrom: string | null;
  minimumLeaseMonths: number;
  updatedAt: string;
  /** Present for radius searches; exact public listing point used by the map. */
  location?: { latitude: number; longitude: number };
  /** Straight-line distance from the requested search point. */
  distanceKm?: number;
}

/** Fixed fees use the stated monthly occupancy/service basis; usage rates and unknown amounts are never added to the fixed total. */
export type RentalFee =
  | { name: string; kind: 'FIXED'; amount: number; unit: string }
  | { name: string; kind: 'USAGE'; amount: number; unit: string }
  | { name: string; kind: 'UNKNOWN'; amount: null; unit: string };


export interface RentalListingImage {
  src: string;
  alt: string;
  credit: string;
}

export type RentalPhotoCategory = 'LIVING' | 'KITCHEN' | 'BATHROOM' | 'ENTRANCE';

export interface RentalPhoto extends RentalListingImage {
  id: string;
  category: RentalPhotoCategory;
}

/** Detail-only fields stay separate from the lightweight listing summary. */
export interface RentalListingDetail extends RentalListing {
  /** Exact address supplied by the publisher; detail only, including anonymous requests. */
  property: RentalListing['property'] & Partial<Pick<Property, 'addressLine'>>;
  video?: { url: string; seconds: number | null } | null;
  gallery: RentalPhoto[];
  bedroomDescription: string | null;
  furnishingDescription: string | null;
  description: string[];
  paymentTerms: string | null;
  foreignTenantsAllowed: boolean | null;
  houseRules: string[];
  depositReturnPolicy: string | null;
  additionalAmenities: string[];
  unavailableAmenities: string[];
  areaImage: RentalListingImage | null;
  advertiser: {
    displayName: string;
    roleLabel: string;
    maskedPhone: string | null;
    memberSince: string | null;
    activeListingsCount: number | null;
  } | null;
}
