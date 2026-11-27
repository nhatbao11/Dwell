import { PropertyType, UserRole } from '@dwell/types';
import { BriefcaseBusiness, HousePlus, MapPin, ShieldCheck } from '@/components/ui/icons';
import type { LucideIcon } from '@/components/ui/icons';

export interface RoleNavigationAction {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const ROLE_NAVIGATION_ACTIONS: Record<UserRole, RoleNavigationAction> = {
  [UserRole.TENANT]: {
    href: '/account/search',
    label: 'Tìm gần công ty',
    icon: MapPin,
  },
  [UserRole.LANDLORD]: {
    href: '/landlord/listings/new',
    label: 'Đăng tin cho thuê',
    icon: HousePlus,
  },
  [UserRole.ADMIN]: {
    href: '/admin/users',
    label: 'Quản trị hệ thống',
    icon: ShieldCheck,
  },
  [UserRole.COLLABORATOR]: {
    href: '/collaborator/jobs',
    label: 'Công việc của tôi',
    icon: BriefcaseBusiness,
  },
};

export const COMMON_NAVIGATION = [
  { href: '/search', label: 'Tìm nhà' },
  { href: '/cam-nang', label: 'Cẩm nang thuê' },
  { href: '/tuyen-dung', label: 'Hồ sơ xin việc' },
];

export const FOOTER_RENTAL_LINKS = [
  { label: 'Phòng trọ', propertyType: PropertyType.BOARDING_HOUSE },
  { label: 'Studio', propertyType: PropertyType.MINI_APARTMENT },
  { label: 'Căn hộ dịch vụ', propertyType: PropertyType.APARTMENT, typeLabel: 'Căn hộ dịch vụ' },
  { label: 'Villa', propertyType: PropertyType.VILLA },
  { label: 'Biệt thự', propertyType: PropertyType.MANSION },
];
