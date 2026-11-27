export type FeeMode = "FIXED" | "USAGE" | "NEGOTIATED" | "UNKNOWN";
export interface DraftFee {
  id: string;
  name: string;
  amount: string;
  unit: string;
  mode: FeeMode;
}
/** Empty optional fees are unknown, never zero; unused extra rows are omitted. */
export function normalizeListingFees(fees: readonly DraftFee[]): DraftFee[] {
  return fees
    .filter((fee) => fee.name.trim() !== "" || fee.amount.trim() !== "")
    .map((fee) => {
      const unknown =
        (fee.mode === "FIXED" || fee.mode === "USAGE") &&
        fee.amount.trim() === "";
      const mode = unknown ? "UNKNOWN" : fee.mode;
      return {
        ...fee,
        name: fee.name.trim(),
        mode,
        amount:
          mode === "UNKNOWN" || mode === "NEGOTIATED" ? "" : fee.amount.trim(),
      };
    });
}

export interface ListingDraft {
  latitude?: number;
  longitude?: number;
  locationConfirmed?: boolean;
  type: string;
  province: string;
  district: string;
  ward: string;
  address: string;
  poster: string;
  title: string;
  area: string;
  bedrooms?: string;
  loft: string;
  loftArea: string;
  bathroom: string;
  kitchen: string;
  balcony: string;
  window: string;
  furnishing: string;
  equipment: string[];
  amenities: string[];
  entrance: string;
  curfew: string;
  curfewNote?: string;
  closeTime: string;
  openTime: string;
  pets: string;
  petsNote: string;
  cooking: string;
  availability: string;
  availableDate: string;
  description: string;
  rent: string;
  fees: DraftFee[];
  deposit: string;
  depositBasis: string;
  depositPolicy: string;
  minLease: string;
  contractMonths: string;
  renewal: string;
  noticeDays: string;
  maxTenants: string;
  visitors: string;
  smoking: string;
  noise: string;
  quietStart: string;
  quietEnd: string;
  otherRules: string;
  contactName: string;
  phone: string;
  email: string;
  mediaConsent: boolean;
  consent: boolean;
}

export interface ListingMediaRef {
  assetId: string;
  slot: string;
}
export interface ListingWrite {
  version: number;
  draft: ListingDraft;
  media: ListingMediaRef[];
  cover: number;
}
export interface ListingAsset {
  id: string;
  kind: "IMAGE" | "VIDEO";
  status: "PENDING" | "PROCESSING" | "READY" | "REJECTED";
  url: string | null;
  thumbnailUrl?: string | null;
  width: number | null;
  height: number | null;
  seconds: number | null;
  size: number;
  fingerprint: string | null;
  name: string;
}
export interface OwnerListing extends ListingWrite {
  id: string;
  state:
    | "draft"
    | "uploading"
    | "processing"
    | "pending"
    | "approved"
    | "published"
    | "hidden"
    | "expired";
  moderationStatus: string;
  canPublish: boolean;
  reason: string | null;
  updatedAt: string;
  assets: ListingAsset[];
}

export interface SubmissionFile {
  slot: string;
  name: string;
  mime: string;
  size: number;
  fingerprint: string;
}
export interface SubmissionPrepare {
  requestId: string;
  listingId?: string;
  version: number;
  draft: ListingDraft;
  cover: number;
  files: SubmissionFile[];
  media: ListingMediaRef[];
}
export interface SubmissionGrant {
  slot: string;
  id: string;
  uploadUrl?: string;
  headers?: Record<string, string>;
}
export interface PreparedSubmission {
  requestId: string;
  listing: OwnerListing;
  grants: SubmissionGrant[];
}
export interface ListingAccountSummary {
  totalCredits: number;
  usedCredits: number;
  remainingCredits: number;
}
export interface ModerationListing {
  id: string;
  revision: number;
  submittedAt: string;
  status: string;
  draft: ListingDraft;
  media: ListingMediaRef[];
  cover: number;
  assets: ListingAsset[];
  owner: { id: string; fullName: string; email: string; phone: string };
  checks: string[];
  reason: string | null;
}

export interface ListingLocation {
  latitude: number;
  longitude: number;
  address: string;
  ward: string;
  district: string;
  province: string;
  label: string;
  /** Geocoder suggestion accuracy; area means only administrative boundaries were resolved.
   * Confirmation does not certify the owner-provided street or house number. */
  precision: "address" | "street" | "area";
}

/** Current two-level Vietnamese administrative hierarchy. */
export interface AdministrativeUnit {
  code: string;
  name: string;
  provinceCode?: string;
  latitude: number | null;
  longitude: number | null;
}
