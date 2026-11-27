import type { RentalListing } from '@dwell/types';

/** Persist only public summary fields, never the detail response or contact data. */
export function savedListingSnapshot(value: unknown): RentalListing | undefined {
  if (!value || typeof value !== 'object') return;
  const v = value as Partial<RentalListing>;
  if (
    ['id', 'title', 'typeLabel', 'costNote', 'updatedAt'].some(
      (key) => typeof v[key as keyof RentalListing] !== 'string',
    )
  )
    return;
  if ([v.areaSqm].some((n) => typeof n !== 'number' || !Number.isFinite(n) || n < 0)) return;
  if (
    v.basePriceMonthly !== null &&
    (typeof v.basePriceMonthly !== 'number' ||
      !Number.isFinite(v.basePriceMonthly) ||
      v.basePriceMonthly < 0)
  )
    return;
  if (
    [v.maxTenants, v.minimumLeaseMonths].some(
      (n) => n !== null && (typeof n !== 'number' || !Number.isFinite(n) || n < 0),
    )
  )
    return;
  if (
    v.depositAmount !== null &&
    (typeof v.depositAmount !== 'number' || !Number.isFinite(v.depositAmount))
  )
    return;
  if (v.availableFrom !== null && typeof v.availableFrom !== 'string') return;
  if (
    !v.property ||
    typeof v.property !== 'object' ||
    ['province', 'district', 'ward', 'propertyType'].some(
      (key) => typeof v.property?.[key as keyof RentalListing['property']] !== 'string',
    )
  )
    return;
  if (
    !v.image ||
    typeof v.image !== 'object' ||
    ['src', 'alt', 'credit'].some(
      (key) => typeof v.image?.[key as keyof RentalListing['image']] !== 'string',
    )
  )
    return;
  if (!Array.isArray(v.amenities) || !v.amenities.every((key) => typeof key === 'string')) return;
  if (
    !Array.isArray(v.fees) ||
    !v.fees.every(
      (fee) =>
        fee &&
        typeof fee.name === 'string' &&
        typeof fee.unit === 'string' &&
        (fee.kind === 'UNKNOWN'
          ? fee.amount === null
          : ['FIXED', 'USAGE'].includes(fee.kind) && Number.isFinite(fee.amount)),
    )
  )
    return;
  return {
    id: v.id!,
    title: v.title!,
    typeLabel: v.typeLabel!,
    areaSqm: v.areaSqm!,
    basePriceMonthly: v.basePriceMonthly!,
    ...(typeof v.priceLabel === 'string' ? { priceLabel: v.priceLabel } : {}),
    maxTenants: v.maxTenants ?? null,
    depositAmount: v.depositAmount!,
    minimumLeaseMonths: v.minimumLeaseMonths ?? null,
    availableFrom: v.availableFrom!,
    updatedAt: v.updatedAt!,
    costNote: v.costNote!,
    ...(typeof v.fixedCostBasis === 'string' ? { fixedCostBasis: v.fixedCostBasis } : {}),
    ...(v.location &&
    Number.isFinite(v.location.latitude) &&
    Math.abs(v.location.latitude) <= 90 &&
    Number.isFinite(v.location.longitude) &&
    Math.abs(v.location.longitude) <= 180
      ? { location: { latitude: v.location.latitude, longitude: v.location.longitude } }
      : {}),
    property: {
      propertyType: v.property.propertyType,
      province: v.property.province,
      district: v.property.district,
      ward: v.property.ward,
      ...(typeof v.property.addressLine === 'string'
        ? { addressLine: v.property.addressLine }
        : {}),
    },
    image: { src: v.image.src, alt: v.image.alt, credit: v.image.credit },
    amenities: [...v.amenities],
    fees: v.fees.map((fee) => ({
      name: fee.name,
      kind: fee.kind,
      amount: fee.amount,
      unit: fee.unit,
    })) as RentalListing['fees'],
  };
}
