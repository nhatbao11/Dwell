import { PropertyType } from '@dwell/types';

export const RENTAL_DISTRICTS = [
  'Quận 1',
  'Quận Bình Thạnh',
  'Quận 7',
  'TP. Thủ Đức',
  'Quận 10',
  'Quận Tân Bình',
] as const;
export const PROPERTY_TYPE_OPTIONS = [
  { value: PropertyType.BOARDING_HOUSE, label: 'Phòng trọ' },
  { value: PropertyType.MINI_APARTMENT, label: 'Studio' },
  { value: PropertyType.APARTMENT, label: 'Căn hộ & căn hộ dịch vụ' },
];

export const RENTAL_TYPE_LABELS = ['Phòng trọ', 'Studio', 'Căn hộ dịch vụ', 'Căn hộ'];
export const FILTER_AMENITIES = [
  { value: 'air_conditioner', label: 'Máy lạnh' },
  { value: 'wifi', label: 'Internet' },
  { value: 'washing_machine', label: 'Máy giặt' },
  { value: 'private_kitchen', label: 'Bếp riêng' },
  { value: 'parking', label: 'Chỗ để xe' },
  { value: 'elevator', label: 'Thang máy' },
];
export const FURNISHING_OPTIONS = [
  { value: 'none', label: 'Không nội thất' },
  { value: 'basic', label: 'Cơ bản' },
  { value: 'full', label: 'Đầy đủ' },
];
export const RENTAL_SORT_OPTIONS = [
  { value: 'newest', label: 'Mới cập nhật' },
  { value: 'price-asc', label: 'Giá thấp đến cao' },
  { value: 'price-desc', label: 'Giá cao đến thấp' },
  { value: 'area-desc', label: 'Diện tích lớn nhất' },
];
export const RENTAL_PAGE_SIZE = 6;
