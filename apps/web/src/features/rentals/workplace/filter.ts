import { fullPublicLocationLabel } from '@/lib/location-label';
import type {
  WorkplaceFilters,
  WorkplaceFacts,
  WorkplaceLocation,
  WorkplacePreview,
  WorkplaceListing,
} from './types';
export const DEFAULT_RADIUS_KM = 5;
export const RADIUS_OPTIONS = [5, 10] as const;
export const ROOM_TYPES = ['Phòng trọ', 'Studio', 'Căn hộ mini', 'Căn hộ dịch vụ', 'Căn hộ'];
export const ROOM_AMENITIES = {
  wc: 'WC riêng',
  balcony: 'Ban công',
  ac: 'Máy lạnh',
  windows: 'Cửa sổ',
  mezzanine: 'Gác lửng',
  kitchen: 'Bếp riêng',
  furniture: 'Nội thất',
  washer: 'Máy giặt',
};
export const BUILDING_AMENITIES = {
  elevator: 'Thang máy',
  parking: 'Chỗ để xe',
  security: 'Bảo vệ',
  camera: 'Camera an ninh',
  internet: 'Internet',
  cleaning: 'Dọn vệ sinh',
};
export const LIVING_RULES = {
  freeHours: 'Giờ giấc tự do',
  noLandlord: 'Không chung chủ',
  pets: 'Cho nuôi thú cưng',
};
export const FEE_FILTERS = {
  parking: 'Đã cập nhật phí gửi xe',
  management: 'Đã cập nhật phí quản lý',
  internet: 'Đã cập nhật phí Internet',
  cleaning: 'Đã cập nhật phí vệ sinh',
  electricity: 'Đã cập nhật giá điện',
  water: 'Đã cập nhật giá nước',
};
export const PRICE_OPTIONS = {
  '': 'Giá thuê',
  lt3: 'Dưới 3 triệu',
  '3-5': '3–5 triệu',
  '5-8': '5–8 triệu',
  gt8: 'Trên 8 triệu',
};
export const SORT_OPTIONS = {
  distance: 'Gần công ty nhất',
  priceAsc: 'Giá thấp đến cao',
  priceDesc: 'Giá cao đến thấp',
  newest: 'Mới đăng gần đây',
};
export function emptyWorkplaceFilters(): WorkplaceFilters {
  return {
    price: '',
    types: [],
    quick: [],
    minPrice: '',
    maxPrice: '',
    minSize: '',
    maxSize: '',
    amenities: [],
    building: [],
    rules: [],
    fees: [],
    knownFixed: false,
    people: '',
  };
}
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = Math.PI / 180,
    dlat = (b.lat - a.lat) * rad,
    dlng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dlat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dlng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}
export function hasFact(value: unknown) {
  return ['included', 'free', 'paid'].includes(String(value));
}
export function validateWorkplaceFilters(f: WorkplaceFilters) {
  for (const [min, max, label] of [
    [f.minPrice, f.maxPrice, 'Giá thuê'],
    [f.minSize, f.maxSize, 'Diện tích'],
  ]) {
    if ([min, max].some((v) => v !== '' && (!Number.isFinite(Number(v)) || Number(v) < 0)))
      return `${label} phải là số không âm.`;
    if (min !== '' && max !== '' && Number(min) > Number(max))
      return `${label} tối thiểu không được lớn hơn tối đa.`;
  }
  return null;
}
/** Bounded UI fixture filtering. Production geo queries belong to the independent PostGIS API. */
export function nearbyRooms(
  data: WorkplacePreview,
  place: WorkplaceLocation,
  filters: WorkplaceFilters,
  sort: string,
  radiusKm = DEFAULT_RADIUS_KM,
): WorkplaceListing[] {
  if (validateWorkplaceFilters(filters)) return [];
  return data.rooms
    .flatMap(({ listing, facts }) => {
      if (facts.status !== 'published' || facts.lat === null || facts.lng === null) return [];
      const distance = distanceKm(place, { lat: facts.lat, lng: facts.lng });
      if (distance > radiusKm) return [];
      const quotedPrice = listing.basePriceMonthly;
      const price = quotedPrice ?? 0;
      if (quotedPrice === null && (filters.price || filters.minPrice || filters.maxPrice))
        return [];
      if (
        (filters.price === 'lt3' && price >= 3000000) ||
        (filters.price === '3-5' && (price < 3000000 || price >= 5000000)) ||
        (filters.price === '5-8' && (price < 5000000 || price >= 8000000)) ||
        (filters.price === 'gt8' && price < 8000000)
      )
        return [];
      if (filters.types.length && !filters.types.includes(listing.typeLabel)) return [];
      if (
        (filters.minPrice !== '' && price < Number(filters.minPrice)) ||
        (filters.maxPrice !== '' && price > Number(filters.maxPrice)) ||
        (filters.minSize !== '' && listing.areaSqm < Number(filters.minSize)) ||
        (filters.maxSize !== '' && listing.areaSqm > Number(filters.maxSize))
      )
        return [];
      if (
        filters.quick.some(
          (k) => !hasFact(k === 'freeHours' ? facts.rules[k] : facts.amenities[k]),
        ) ||
        filters.amenities.some((k) => !hasFact(facts.amenities[k])) ||
        filters.rules.some((k) => !hasFact(facts.rules[k])) ||
        filters.building.some((k) => !hasFact(facts.building[k]))
      )
        return [];
      if (filters.people && Number(facts.rules.maxPeople ?? 0) < Number(filters.people)) return [];
      if (filters.fees.some((k) => facts.services[k] === null || facts.services[k] === undefined))
        return [];
      if (
        filters.knownFixed &&
        ['parking', 'management', 'internet', 'cleaning'].some(
          (k) => facts.services[k] === null || facts.services[k] === undefined,
        )
      )
        return [];
      return [{ listing, facts, distance }];
    })
    .sort((a, b) =>
      sort === 'priceAsc'
        ? (a.listing.basePriceMonthly ?? Infinity) - (b.listing.basePriceMonthly ?? Infinity)
        : sort === 'priceDesc'
          ? (b.listing.basePriceMonthly ?? -Infinity) - (a.listing.basePriceMonthly ?? -Infinity)
          : sort === 'newest'
            ? b.facts.postedAt.localeCompare(a.facts.postedAt)
            : a.distance - b.distance,
    );
}

export function listingFacts(listing: import('@dwell/types').RentalListing): WorkplaceFacts | null {
  if (!listing.location || listing.distanceKm === undefined) return null;
  const amenityText = listing.amenities.map(normalizePlace);
  const includes = (...needles: string[]) =>
    amenityText.some((item) => needles.some((needle) => item.includes(normalizePlace(needle))));
  const fee = (name: string) =>
    listing.fees.find((item) => normalizePlace(item.name).includes(normalizePlace(name)))?.amount ??
    null;
  return {
    id: listing.id,
    roomId: listing.id,
    title: listing.title,
    area: fullPublicLocationLabel(listing.property),
    lat: listing.location.latitude,
    lng: listing.location.longitude,
    price: listing.basePriceMonthly,
    type: listing.typeLabel,
    size: listing.areaSqm,
    postedAt: listing.updatedAt,
    cover: listing.image.src,
    amenities: {
      wc: includes('wc riêng', 'nhà vệ sinh riêng') ? 'included' : 'unknown',
      balcony: includes('ban công') ? 'included' : 'unknown',
      ac: includes('máy lạnh', 'điều hòa') ? 'included' : 'unknown',
      windows: includes('cửa sổ') ? 'included' : 'unknown',
      mezzanine: includes('gác lửng') ? 'included' : 'unknown',
      kitchen: includes('bếp riêng', 'bếp nấu') ? 'included' : 'unknown',
      furniture: includes('nội thất') ? 'included' : 'unknown',
      washer: includes('máy giặt') ? 'included' : 'unknown',
    },
    building: {
      elevator: includes('thang máy') ? 'included' : 'unknown',
      parking: includes('chỗ để xe', 'bãi đỗ xe') ? 'included' : 'unknown',
      security: includes('bảo vệ') ? 'included' : 'unknown',
      camera: includes('camera') ? 'included' : 'unknown',
      internet: includes('internet', 'wifi') ? 'included' : 'unknown',
      cleaning: fee('vệ sinh') !== null ? 'paid' : 'unknown',
    },
    services: {
      parking: fee('gửi xe'),
      management: fee('quản lý'),
      internet: fee('internet'),
      cleaning: fee('vệ sinh'),
      electricity: fee('điện'),
      water: fee('nước'),
    },
    rules: {
      freeHours: 'unknown',
      noLandlord: 'unknown',
      pets: 'unknown',
      maxPeople: listing.maxTenants ?? '',
    },
    status: 'published',
  };
}
export function kmLabel(distance: number) {
  return `${distance.toFixed(1).replace('.', ',')} km`;
}
export function normalizePlace(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim();
}
