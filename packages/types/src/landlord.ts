export type FeeMode = "FIXED" | "USAGE" | "NEGOTIATED" | "UNKNOWN";
export interface DraftFee {
  id: string;
  name: string;
  amount: string;
  unit: string;
  mode: FeeMode;
}
export interface ListingDraft {
  type: string;
  province: string;
  district: string;
  ward: string;
  address: string;
  poster: string;
  title: string;
  area: string;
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
  state: "draft" | "pending" | "published" | "hidden" | "expired";
  moderationStatus: string;
  canPublish: boolean;
  reason: string | null;
  updatedAt: string;
  assets: ListingAsset[];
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
