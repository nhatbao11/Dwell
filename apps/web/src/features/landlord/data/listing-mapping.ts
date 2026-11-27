import { rentalPriceAmount } from '@dwell/types';
import { normalizeListingFees, PropertyType, type OwnerListing } from '@dwell/types';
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
    basePriceMonthly: rentalPriceAmount(d.rent),
    priceLabel: rentalPriceAmount(d.rent) === null ? d.rent.trim() : null,
    depositAmount: d.deposit === '' ? null : Number(d.deposit),
    maxTenants: d.type === 'Mặt bằng' ? null : Number(d.maxTenants || 1),
    amenities: d.amenities,
    property: {
      propertyType:
        d.type === 'Mặt bằng'
          ? PropertyType.COMMERCIAL_SPACE
          : d.type === 'Phòng trọ'
            ? PropertyType.BOARDING_HOUSE
            : d.type === 'Studio'
              ? PropertyType.MINI_APARTMENT
              : d.type === 'Villa'
                ? PropertyType.VILLA
                : d.type === 'Biệt thự'
                  ? PropertyType.MANSION
                  : PropertyType.APARTMENT,
      province: d.province,
      district: d.district,
      ward: d.ward,
    },
    typeLabel: d.type,
    image: image(cover),
    gallery: photos.map(({ ref, asset }) => ({
      ...image(asset!.url!),
      id:
        entry.media.filter((item) => item.assetId === ref.assetId).length > 1
          ? `${ref.assetId}:${ref.slot}`
          : ref.assetId,
      category:
        d.type === 'Mặt bằng'
          ? 'SPACE'
          : ref.slot === 'photo-2'
            ? 'BATHROOM'
            : ref.slot === 'photo-3'
              ? 'KITCHEN'
              : ref.slot === 'photo-4'
                ? 'ENTRANCE'
                : 'LIVING',
    })),
    fees: normalizeListingFees(d.fees).map((f) =>
      f.mode === 'UNKNOWN' || f.mode === 'NEGOTIATED'
        ? { name: f.name, kind: 'UNKNOWN', amount: null, unit: f.unit }
        : { name: f.name, kind: f.mode, amount: Number(f.amount || 0), unit: f.unit },
    ),
    costNote: 'Chi phí do chủ nhà khai báo',
    availableFrom: d.availability === 'date' ? d.availableDate : null,
    minimumLeaseMonths: d.minLease ? Number(d.minLease) : null,
    updatedAt: entry.updatedAt,
    bedroomDescription:
      ['Căn hộ', 'Căn hộ dịch vụ', 'Villa', 'Biệt thự'].includes(d.type) && d.bedrooms
        ? `${d.bedrooms} phòng ngủ`
        : null,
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
    ...(['media_failed', 'changes_requested', 'rejected'].includes(entry.moderationStatus)
      ? { issue: 'moderation' as const }
      : {}),
  };
}
