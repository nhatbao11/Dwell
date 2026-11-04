import { PropertyType, UserRole } from '@dwell/types';

export const ROLE_NAVIGATION_ACTIONS: Record<UserRole, { href: string; label: string }> = {
  [UserRole.TENANT]: { href: '/account/search', label: 'Tìm gần công ty' },
  [UserRole.LANDLORD]: { href: '/landlord/listings/new', label: 'Đăng tin cho thuê' },
  [UserRole.ADMIN]: { href: '/admin/users', label: 'Quản trị' },
  [UserRole.COLLABORATOR]: { href: '/collaborator/jobs', label: 'Công việc của tôi' },
};

export const MAIN_NAVIGATION = [
  { href: '/search', label: 'Tìm nhà' },
  { href: '/#chu-nha', label: 'Dành cho chủ nhà' },
  { href: '/#chi-phi', label: 'Cẩm nang thuê' },
];

export const ACCOUNT_NAVIGATION = [
  { href: '/search', label: 'Tìm nhà' },
  { href: '/saved', label: 'Đã lưu' },
  { href: '/#chi-phi', label: 'Cẩm nang thuê' },
];

export const FOOTER_RENTAL_LINKS = [
  { label: 'Phòng trọ', propertyType: PropertyType.BOARDING_HOUSE },
  { label: 'Studio', propertyType: PropertyType.MINI_APARTMENT },
  { label: 'Căn hộ dịch vụ', propertyType: PropertyType.APARTMENT, typeLabel: 'Căn hộ dịch vụ' },
  { label: 'Căn hộ', propertyType: PropertyType.APARTMENT, typeLabel: 'Căn hộ' },
];
