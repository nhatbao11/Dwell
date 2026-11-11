import type { ListingDraftDto } from "./listings.dto.js";

const OPTIONAL_TEXT = [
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
  return {
    ...Object.fromEntries(OPTIONAL_TEXT.map((key) => [key, ""])),
    ...(value as ListingDraftDto),
  } as ListingDraftDto;
}

export function storedDraft(input: ListingDraftDto) {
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
  return draft;
}
