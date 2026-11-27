import { PropertyType } from '@dwell/types';

export interface ProvinceOption {
  code: string;
  name: string;
  latitude?: number;
  longitude?: number;
}

export const VIETNAM_PROVINCES: ProvinceOption[] = [
  { code: '01', name: 'Thành phố Hà Nội', latitude: 21.01089, longitude: 105.720246 },
  { code: '79', name: 'Thành phố Hồ Chí Minh', latitude: 11.163651, longitude: 106.636408 },
  { code: '48', name: 'Thành phố Đà Nẵng', latitude: 15.630986, longitude: 107.965607 },
  { code: '31', name: 'Thành phố Hải Phòng', latitude: 20.878313, longitude: 106.488218 },
  { code: '92', name: 'Thành phố Cần Thơ', latitude: 9.743722, longitude: 105.756951 },
  { code: '46', name: 'Thành phố Huế', latitude: 16.331554, longitude: 107.517311 },
  { code: '24', name: 'Thành phố Bắc Ninh', latitude: 21.362619, longitude: 106.629202 },
  { code: '22', name: 'Thành phố Quảng Ninh', latitude: 21.192149, longitude: 107.189503 },
  { code: '75', name: 'Thành phố Đồng Nai', latitude: 11.700254, longitude: 106.985392 },
  { code: '91', name: 'Tỉnh An Giang', latitude: 10.31725, longitude: 105.034738 },
  { code: '96', name: 'Tỉnh Cà Mau', latitude: 9.14215, longitude: 105.157947 },
  { code: '04', name: 'Tỉnh Cao Bằng', latitude: 22.672332, longitude: 106.252705 },
  { code: '66', name: 'Tỉnh Đắk Lắk', latitude: 12.733941, longitude: 108.328935 },
  { code: '11', name: 'Tỉnh Điện Biên', latitude: 21.691852, longitude: 103.235687 },
  { code: '82', name: 'Tỉnh Đồng Tháp', latitude: 10.417293, longitude: 105.78894 },
  { code: '52', name: 'Tỉnh Gia Lai', latitude: 13.891969, longitude: 108.439399 },
  { code: '42', name: 'Tỉnh Hà Tĩnh', latitude: 18.291217, longitude: 105.734876 },
  { code: '33', name: 'Tỉnh Hưng Yên', latitude: 20.565652, longitude: 106.305068 },
  { code: '56', name: 'Tỉnh Khánh Hòa', latitude: 12.068978, longitude: 108.961002 },
  { code: '12', name: 'Tỉnh Lai Châu', latitude: 22.348089, longitude: 103.257207 },
  { code: '68', name: 'Tỉnh Lâm Đồng', latitude: 11.673875, longitude: 107.968223 },
  { code: '20', name: 'Tỉnh Lạng Sơn', latitude: 21.834362, longitude: 106.476678 },
  { code: '15', name: 'Tỉnh Lào Cai', latitude: 22.033259, longitude: 104.320718 },
  { code: '40', name: 'Tỉnh Nghệ An', latitude: 19.237445, longitude: 104.944074 },
  { code: '37', name: 'Tỉnh Ninh Bình', latitude: 20.31093, longitude: 106.045512 },
  { code: '25', name: 'Tỉnh Phú Thọ', latitude: 20.793997, longitude: 105.251946 },
  { code: '51', name: 'Tỉnh Quảng Ngãi', latitude: 14.655124, longitude: 107.985193 },
  { code: '44', name: 'Tỉnh Quảng Trị', latitude: 16.950028, longitude: 106.8186 },
  { code: '14', name: 'Tỉnh Sơn La', latitude: 21.305545, longitude: 103.970095 },
  { code: '80', name: 'Tỉnh Tây Ninh', latitude: 11.487062, longitude: 106.132183 },
  { code: '19', name: 'Tỉnh Thái Nguyên', latitude: 22.085287, longitude: 105.810968 },
  { code: '38', name: 'Tỉnh Thanh Hóa', latitude: 19.969056, longitude: 105.491916 },
  { code: '08', name: 'Tỉnh Tuyên Quang', latitude: 22.48968, longitude: 105.098741 },
  { code: '86', name: 'Tỉnh Vĩnh Long', latitude: 9.995448, longitude: 106.291898 },
];

export const normalizeRegion = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .replace(/^(thanh pho|tinh|tp\.?|phuong|xa|dac khu)\s*/i, '')
    .replace(/[^a-z0-9]/g, '');

export function findProvince(nameOrCode?: string): ProvinceOption | undefined {
  if (!nameOrCode || typeof nameOrCode !== 'string') return undefined;
  const trimmed = nameOrCode.trim();
  if (!trimmed) return undefined;
  const byCode = VIETNAM_PROVINCES.find((p) => p.code === trimmed);
  if (byCode) return byCode;
  const normalized = normalizeRegion(trimmed);
  if (normalized === 'hcm' || normalized === 'tphcm' || normalized === 'saigon') {
    return VIETNAM_PROVINCES.find((p) => p.code === '79');
  }
  if (normalized === 'hn') {
    return VIETNAM_PROVINCES.find((p) => p.code === '01');
  }
  return VIETNAM_PROVINCES.find(
    (p) => normalizeRegion(p.name) === normalized || p.name === trimmed,
  );
}

const HCM_KNOWN_AREAS = new Set(
  [
    'Quận 1',
    'Quận 2',
    'Quận 3',
    'Quận 4',
    'Quận 5',
    'Quận 6',
    'Quận 7',
    'Quận 8',
    'Quận 9',
    'Quận 10',
    'Quận 11',
    'Quận 12',
    'TP. Thủ Đức',
    'Thủ Đức',
    'Bình Thạnh',
    'Quận Bình Thạnh',
    'Phú Nhuận',
    'Quận Phú Nhuận',
    'Tân Bình',
    'Quận Tân Bình',
    'Tân Phú',
    'Quận Tân Phú',
    'Gò Vấp',
    'Quận Gò Vấp',
    'Bình Tân',
    'Quận Bình Tân',
    'Phường Bình Tân',
    'Nhà Bè',
    'Huyện Nhà Bè',
    'Bình Chánh',
    'Huyện Bình Chánh',
    'Hóc Môn',
    'Huyện Hóc Môn',
    'Củ Chi',
    'Huyện Củ Chi',
    'Cần Giờ',
    'Huyện Cần Giờ',
  ].map(normalizeRegion),
);

const HANOI_KNOWN_AREAS = new Set(
  [
    'Ba Đình',
    'Hoàn Kiếm',
    'Tây Hồ',
    'Long Biên',
    'Cầu Giấy',
    'Đống Đa',
    'Hai Bà Trưng',
    'Hoàng Mai',
    'Thanh Xuân',
    'Nam Từ Liêm',
    'Bắc Từ Liêm',
    'Hà Đông',
    'Gia Lâm',
    'Đông Anh',
    'Thanh Trì',
  ].map(normalizeRegion),
);

const DANANG_KNOWN_AREAS = new Set(
  ['Hải Châu', 'Thanh Khê', 'Sơn Trà', 'Ngũ Hành Sơn', 'Liên Chiểu', 'Cẩm Lệ', 'Hòa Vang'].map(
    normalizeRegion,
  ),
);

export function inferProvinceFromArea(
  areaName?: string,
  areas?: { district: string; province: string }[],
): ProvinceOption | undefined {
  if (!areaName || typeof areaName !== 'string') return undefined;
  const direct = findProvince(areaName);
  if (direct) return direct;
  const norm = normalizeRegion(areaName);
  if (!norm) return undefined;
  if (areas?.length) {
    const matched = areas.find((a) => normalizeRegion(a.district) === norm && a.province);
    if (matched) {
      const fromArea = findProvince(matched.province);
      if (fromArea) return fromArea;
    }
  }
  if (HCM_KNOWN_AREAS.has(norm) || /^quan\d+$/.test(norm)) {
    return VIETNAM_PROVINCES.find((p) => p.code === '79');
  }
  if (HANOI_KNOWN_AREAS.has(norm)) {
    return VIETNAM_PROVINCES.find((p) => p.code === '01');
  }
  if (DANANG_KNOWN_AREAS.has(norm)) {
    return VIETNAM_PROVINCES.find((p) => p.code === '48');
  }
  return undefined;
}

export const RENTAL_DISTRICTS = ['TP. Thủ Đức', 'Quận 1', 'Quận 7', 'Bình Thạnh'] as const;
export const DEFAULT_RENTAL_AREAS = [
  { district: 'TP. Thủ Đức', province: 'TP. Hồ Chí Minh' },
  { district: 'Quận 1', province: 'TP. Hồ Chí Minh' },
  { district: 'Quận 7', province: 'TP. Hồ Chí Minh' },
  { district: 'Bình Thạnh', province: 'TP. Hồ Chí Minh' },
  { district: 'Quận 3', province: 'TP. Hồ Chí Minh' },
  { district: 'Quận 10', province: 'TP. Hồ Chí Minh' },
] as const;
export const PROPERTY_TYPE_OPTIONS = [
  { value: PropertyType.BOARDING_HOUSE, label: 'Phòng trọ' },
  { value: PropertyType.MINI_APARTMENT, label: 'Studio' },
  { value: PropertyType.APARTMENT, label: 'Căn hộ & căn hộ dịch vụ' },
  { value: PropertyType.VILLA, label: 'Villa' },
  { value: PropertyType.MANSION, label: 'Biệt thự' },
  { value: PropertyType.COMMERCIAL_SPACE, label: 'Mặt bằng' },
];

export const RENTAL_TYPE_LABELS = [
  'Phòng trọ',
  'Studio',
  'Căn hộ dịch vụ',
  'Villa',
  'Biệt thự',
  'Căn hộ',
  'Mặt bằng',
];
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
export const RENTAL_PAGE_SIZE = 9;
