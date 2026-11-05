import { PropertyType, type OwnerListing } from '@dwell/types';
import type { ManagedListing, ManagedRentalPreview } from '../types';
export function managedListing(entry: OwnerListing): ManagedListing {
  const d = entry.draft;
  const photos = entry.media
    .filter((m) => m.slot !== 'video')
    .map((m) => ({ ref: m, asset: entry.assets.find((a) => a.id === m.assetId) }))
    .filter((v) => v.asset?.url);
  const image = (src: string) => ({ src, alt: d.title || 'Bản nháp', credit: 'Chủ nhà cung cấp' });
  const cover =
    photos.find((p) => p.ref.slot === `photo-${entry.cover}`)?.asset?.url ||
    photos[0]?.asset?.url ||
    '/images/listing-placeholder.svg';
  const room: ManagedRentalPreview = {
    id: entry.id,
    title: d.title || 'Bản nháp chưa có tiêu đề',
    areaSqm: Number(d.area || 0),
    basePriceMonthly: Number(d.rent || 0),
    depositAmount: d.deposit === '' ? null : Number(d.deposit),
    maxTenants: Number(d.maxTenants || 1),
    amenities: d.amenities,
    property: {
      propertyType:
        d.type === 'Phòng trọ'
          ? PropertyType.BOARDING_HOUSE
          : d.type === 'Studio'
            ? PropertyType.MINI_APARTMENT
            : PropertyType.APARTMENT,
      province: d.province,
      district: d.district,
      ward: d.ward,
    },
    typeLabel: d.type,
    image: image(cover),
    gallery: photos.map(({ ref, asset }) => ({
      ...image(asset!.url!),
      id: ref.assetId,
      category:
        ref.slot === 'photo-2'
          ? 'BATHROOM'
          : ref.slot === 'photo-3'
            ? 'KITCHEN'
            : ref.slot === 'photo-4'
              ? 'ENTRANCE'
              : 'LIVING',
    })),
    fees: d.fees.map((f) =>
      f.mode === 'UNKNOWN' || f.mode === 'NEGOTIATED'
        ? { name: f.name, kind: 'UNKNOWN', amount: null, unit: f.unit }
        : { name: f.name, kind: f.mode, amount: Number(f.amount || 0), unit: f.unit },
    ),
    costNote: 'Chi phí do chủ nhà khai báo',
    availableFrom: d.availability === 'date' ? d.availableDate : null,
    minimumLeaseMonths: Number(d.minLease || 1),
    updatedAt: entry.updatedAt,
    bedroomDescription: null,
    furnishingDescription: d.furnishing,
    description: [d.description],
    paymentTerms: null,
    foreignTenantsAllowed: null,
    houseRules: [d.otherRules].filter(Boolean),
    depositReturnPolicy: d.depositPolicy || null,
    additionalAmenities: d.equipment,
    unavailableAmenities: [],
    areaImage: null,
    advertiser: {
      displayName: d.contactName,
      roleLabel: d.poster,
      maskedPhone: null,
      memberSince: null,
      activeListingsCount: null,
    },
  };
  return {
    id: entry.id,
    version: entry.version,
    server: entry,
    draft: d,
    room,
    state: entry.state,
    views: 0,
    ...(entry.moderationStatus === 'changes_requested' || entry.moderationStatus === 'rejected'
      ? { issue: 'moderation' as const }
      : {}),
  };
}
