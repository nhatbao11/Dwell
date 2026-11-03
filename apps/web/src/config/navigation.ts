import { PropertyType } from '@dwell/types';

export const MAIN_NAVIGATION = [
  { href: '/search', label: 'Tìm nhà' },
  { href: '/#chi-phi', label: 'Cẩm nang thuê' },
  { href: '/#chu-nha', label: 'Dành cho chủ nhà' },
  { href: '/explore', label: 'Khám phá Dwell' },
];

export const FOOTER_RENTAL_LINKS = [
  { label: 'Phòng trọ', propertyType: PropertyType.BOARDING_HOUSE },
  { label: 'Studio', propertyType: PropertyType.MINI_APARTMENT },
  { label: 'Căn hộ dịch vụ', propertyType: PropertyType.APARTMENT, typeLabel: 'Căn hộ dịch vụ' },
  { label: 'Căn hộ', propertyType: PropertyType.APARTMENT, typeLabel: 'Căn hộ' },
];
