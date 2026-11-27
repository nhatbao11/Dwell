import { PropertyType } from '@dwell/types';
import { formatMoney } from '@/lib/format';
import {
  FILTER_AMENITIES,
  FURNISHING_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
  RENTAL_SORT_OPTIONS,
  RENTAL_TYPE_LABELS,
  findProvince,
  inferProvinceFromArea,
} from '../config/search-options';
import type { RentalSearchParams, RentalSearchQuery } from '../types';

const singleValue = (value: string | string[] | undefined): string =>
  typeof value === 'string' ? value : '';
const positiveNumber = (value: string | string[] | undefined) => {
  const text = singleValue(value);
  const number = Number(text);
  return /^\d+(\.\d+)?$/.test(text) && Number.isFinite(number) && number > 0 && number <= 1e12
    ? number
    : undefined;
};
const allowedValues = (value: string | string[] | undefined, allowed: string[]) =>
  [
    ...new Set(
      (Array.isArray(value) ? value : value ? [value] : []).filter((v) => allowed.includes(v)),
    ),
  ].sort();

/** Reject malformed URL input; missing listing attributes never imply a filter match. */
export function parseRentalSearchParams(params: RentalSearchParams): RentalSearchQuery {
  const date = singleValue(params.availableBy);
  const validDate =
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    !Number.isNaN(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date;
  let minPrice = positiveNumber(params.minPrice);
  let maxPrice = positiveNumber(params.maxPrice);
  const priceRange = singleValue(params.priceRange);
  if (priceRange === 'max-3000000') {
    maxPrice = 3000000;
    minPrice = undefined;
  } else if (priceRange === '3000000-5000000') {
    minPrice = 3000000;
    maxPrice = 5000000;
  } else if (priceRange === '5000000-8000000') {
    minPrice = 5000000;
    maxPrice = 8000000;
  } else if (priceRange === '8000000-12000000') {
    minPrice = 8000000;
    maxPrice = 12000000;
  } else if (priceRange === 'min-12000000') {
    minPrice = 12000000;
    maxPrice = undefined;
  } else if (priceRange === 'max-5000000') {
    maxPrice = 5000000;
    minPrice = undefined;
  } else if (priceRange === 'max-10000000') {
    maxPrice = 10000000;
    minPrice = undefined;
  } else if (priceRange === 'max-20000000') {
    maxPrice = 20000000;
    minPrice = undefined;
  } else if (priceRange === 'min-20000000') {
    minPrice = 20000000;
    maxPrice = undefined;
  }
  let minArea = positiveNumber(params.minArea);
  let maxArea = positiveNumber(params.maxArea);
  if (minPrice && maxPrice && minPrice > maxPrice) [minPrice, maxPrice] = [maxPrice, minPrice];
  if (minArea && maxArea && minArea > maxArea) [minArea, maxArea] = [maxArea, minArea];
  const bedrooms = positiveNumber(params.bedrooms);

  const rawProvince = singleValue(params.province);
  const ward = singleValue(params.ward);
  const district = singleValue(params.district);
  const q = singleValue(params.q).trim().slice(0, 100);

  const matchedProv =
    findProvince(rawProvince) || inferProvinceFromArea(district) || inferProvinceFromArea(ward);
  const province = matchedProv ? matchedProv.name : rawProvince;

  return {
    ...(q ? { q } : {}),
    province,
    ward,
    district,
    propertyType: singleValue(params.propertyType),
    typeLabel: singleValue(params.typeLabel),
    minPrice,
    maxPrice,
    minArea,
    maxArea,
    types: allowedValues(params.types, RENTAL_TYPE_LABELS),
    amenities: allowedValues(
      params.amenities,
      FILTER_AMENITIES.map((o) => o.value),
    ),
    furnishing:
      allowedValues(
        params.furnishing,
        FURNISHING_OPTIONS.map((o) => o.value),
      )[0] || '',
    bedrooms: bedrooms && [1, 2, 3].includes(bedrooms) ? bedrooms : undefined,
    availableBy: validDate ? date : '',
    sort: RENTAL_SORT_OPTIONS.some((o) => o.value === singleValue(params.sort))
      ? singleValue(params.sort)
      : 'newest',
    page: Math.min(100000, Math.max(1, Math.floor(positiveNumber(params.page) || 1))),
  };
}

export function rentalSearchHref(
  query: RentalSearchQuery,
  patch: Partial<RentalSearchQuery> = {},
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...query, ...patch })) {
    if (Array.isArray(value)) value.forEach((v) => params.append(key, v));
    else if (value && !(key === 'sort' && value === 'newest') && !(key === 'page' && value === 1))
      params.set(key, String(value));
  }
  return `/search${params.size ? `?${params}` : ''}`;
}

export function getRentalFilterChips(query: RentalSearchQuery) {
  const chips: { key: string; label: string; href: string }[] = [];
  const add = (label: string, patch: Partial<RentalSearchQuery>) =>
    chips.push({
      key: `${Object.keys(patch).sort().join(':')}:${label}`,
      label,
      href: rentalSearchHref(query, { ...patch, page: 1 }),
    });
  if (query.q) add(`Mã/Từ khóa: ${query.q}`, { q: '' });
  if (query.province) add(query.province, { province: '', ward: '', district: '' });
  if (query.ward) add(query.ward, { ward: '' });
  if (query.district && query.district !== query.province && query.district !== query.ward)
    add(query.district, { district: '' });
  // Legacy URLs can express the same type through several parameters.
  // Show one chip and clear every matching parameter when it is removed.
  const typePatches = new Map<string, Partial<RentalSearchQuery>>();
  const addType = (label: string, patch: Partial<RentalSearchQuery>) =>
    typePatches.set(label, { ...typePatches.get(label), ...patch });
  if (query.propertyType)
    addType(
      PROPERTY_TYPE_OPTIONS.find((o) => o.value === query.propertyType)?.label ||
        'Loại hình không có dữ liệu',
      { propertyType: '' },
    );
  if (query.typeLabel) addType(query.typeLabel, { typeLabel: '' });
  query.types.forEach((type) => addType(type, { types: query.types.filter((v) => v !== type) }));
  typePatches.forEach((patch, label) => add(label, patch));
  if (query.minPrice || query.maxPrice) {
    const label =
      query.minPrice && query.maxPrice
        ? `${formatMoney(query.minPrice)} – ${formatMoney(query.maxPrice)}`
        : query.minPrice
          ? `Từ ${formatMoney(query.minPrice)}`
          : `Đến ${formatMoney(query.maxPrice!)}`;
    add(label, { minPrice: undefined, maxPrice: undefined });
  }
  if (query.minArea) add(`Tối thiểu ${query.minArea} m²`, { minArea: undefined });
  if (query.maxArea) add(`Tối đa ${query.maxArea} m²`, { maxArea: undefined });
  if (query.furnishing)
    add(FURNISHING_OPTIONS.find((o) => o.value === query.furnishing)!.label, { furnishing: '' });
  query.amenities.forEach((value) =>
    add(FILTER_AMENITIES.find((o) => o.value === value)!.label, {
      amenities: query.amenities.filter((v) => v !== value),
    }),
  );
  if (query.bedrooms)
    add(`${query.bedrooms === 3 ? '3+' : query.bedrooms} phòng ngủ`, { bedrooms: undefined });
  if (query.availableBy)
    add(`Vào ở trước ${query.availableBy.split('-').reverse().join('/')}`, { availableBy: '' });
  return chips;
}
export function isRentalSearchActive(query: RentalSearchQuery): boolean {
  return getRentalFilterChips(query).length > 0;
}
export function getRentalSearchBadges(query: RentalSearchQuery): string[] {
  return getRentalFilterChips(query).map((chip) => chip.label);
}

/** Present legacy links and multi-select URL filters consistently in every form. */
export function getSelectedRentalTypes(query: RentalSearchQuery): string[] {
  if (query.types.length) return query.types;
  if (query.typeLabel) return [query.typeLabel];
  if (query.propertyType === PropertyType.VILLA) return ['Villa'];
  if (query.propertyType === PropertyType.MANSION) return ['Biệt thự'];
  if (query.propertyType === PropertyType.COMMERCIAL_SPACE) return ['Mặt bằng'];
  if (query.propertyType === PropertyType.BOARDING_HOUSE) return ['Phòng trọ'];
  if (query.propertyType === PropertyType.MINI_APARTMENT) return ['Studio'];
  if (query.propertyType === PropertyType.APARTMENT) return ['Căn hộ', 'Căn hộ dịch vụ'];
  return [];
}
