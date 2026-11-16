import type { ListingDraftDto } from "./listings.dto.js";

const OPTIONAL_TEXT = [
  "loft",
  "bathroom",
  "kitchen",
  "balcony",
  "window",
  "furnishing",
  "entrance",
  "curfew",
  "pets",
  "cooking",
  "depositBasis",
  "depositPolicy",
  "minLease",
  "contractMonths",
  "renewal",
  "noticeDays",
  "maxTenants",
  "visitors",
  "smoking",
  "noise",

  "bedrooms",
  "loftArea",
  "curfewNote",
  "closeTime",
  "openTime",
  "petsNote",
  "availableDate",
  "quietStart",
  "quietEnd",
  "otherRules",
  "email",
] as const;

/** Storage omits unused optional fields; API responses hydrate empty form inputs. */
export function readDraft(value: unknown): ListingDraftDto {
  const supplied = Object.fromEntries(
    Object.entries(value as Partial<ListingDraftDto>).filter(
      ([, field]) => field !== undefined,
    ),
  ) as Partial<ListingDraftDto>;
  return {
    fees: [],
    amenities: [],
    equipment: [],
    ...Object.fromEntries(OPTIONAL_TEXT.map((key) => [key, ""])),
    ...supplied,
  } as ListingDraftDto;
}

export function storedDraft(input: ListingDraftDto) {
  input = readDraft(input);
  const draft: Partial<ListingDraftDto> = { ...input };
  draft.amenities = input.amenities.filter(
    (value) => value.trim() && value.trim() !== "Khác",
  );
  draft.equipment = input.equipment.filter(
    (value) => value.trim() && value.trim() !== "Khác",
  );
  if (draft.loft !== "Có") delete draft.loftArea;
  if (draft.curfew !== "Có quy định giờ giấc") {
    delete draft.curfewNote;
    delete draft.closeTime;
    delete draft.openTime;
  }
  if (draft.pets !== "Cần trao đổi trước") delete draft.petsNote;
  if (draft.availability !== "date") delete draft.availableDate;
  if (draft.noise !== "Có khung giờ hạn chế") {
    delete draft.quietStart;
    delete draft.quietEnd;
  }
  for (const key of OPTIONAL_TEXT) {
    if (!draft[key]?.trim()) delete draft[key];
  }
  draft.fees = input.fees
    .filter(
      (fee) =>
        !(
          fee.mode === "UNKNOWN" &&
          !fee.amount.trim() &&
          (!fee.name.trim() || fee.name.trim() === "Phí khác")
        ),
    )
    .map((fee) => ({
      ...fee,
      name: fee.name.trim(),
      amount: ["UNKNOWN", "NEGOTIATED"].includes(fee.mode) ? "" : fee.amount,
    }));
  if (input.type === "Mặt bằng") {
    delete draft.bedrooms;
    delete draft.loft;
    delete draft.loftArea;
    delete draft.bathroom;
    delete draft.kitchen;
    delete draft.balcony;
    delete draft.window;
    delete draft.furnishing;
    delete draft.curfew;
    delete draft.curfewNote;
    delete draft.closeTime;
    delete draft.openTime;
    delete draft.pets;
    delete draft.petsNote;
    delete draft.cooking;
    delete draft.contractMonths;
    delete draft.renewal;
    delete draft.noticeDays;
    delete draft.maxTenants;
    delete draft.visitors;
    delete draft.smoking;
    delete draft.noise;
    delete draft.quietStart;
    delete draft.quietEnd;
  }
  return draft;
}
