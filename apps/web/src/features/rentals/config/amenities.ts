import {
  Wifi,
  Snowflake,
  WashingMachine,
  Bike,
  Fan,
  Sofa,
  ArrowUpDown,
  Thermometer,
  CookingPot,
  Laptop,
  Sun,
  AirVent,
  BedDouble,
  BedSingle,
  Car,
  Cctv,
  DoorClosed,
  Fence,
  FireExtinguisher,
  Refrigerator,
  Shirt,
  ShieldCheck,
  LockKeyhole,
  Store,
  Zap,
  DoorOpen,
  Bath,
} from '@/components/ui/icons';

export const amenityDetails = {
  wifi: { icon: Wifi, label: 'Internet trong phòng', shortLabel: 'Wifi' },
  air_conditioner: { icon: Snowflake, label: 'Máy lạnh', shortLabel: 'Máy lạnh' },
  washing_machine: { icon: WashingMachine, label: 'Máy giặt chung', shortLabel: 'Máy giặt' },
  parking: { icon: Bike, label: 'Chỗ để xe máy', shortLabel: 'Chỗ để xe' },
  elevator: { icon: ArrowUpDown, label: 'Thang máy', shortLabel: 'Thang máy' },
  fan: { icon: Fan, label: 'Quạt trần', shortLabel: 'Quạt trần' },
  furnished: { icon: Sofa, label: 'Đầy đủ nội thất', shortLabel: 'Full nội thất' },
  water_heater: { icon: Thermometer, label: 'Bình nóng lạnh', shortLabel: 'Nóng lạnh' },
  private_kitchen: { icon: CookingPot, label: 'Bếp nấu ăn riêng', shortLabel: 'Bếp riêng' },
  desk: { icon: Laptop, label: 'Có bàn làm việc', shortLabel: 'Bàn làm việc' },
  window: { icon: Sun, label: 'Cửa sổ thoáng', shortLabel: 'Cửa sổ' },
  bed: { icon: BedDouble, label: 'Giường', shortLabel: 'Giường' },
  mattress: { icon: BedSingle, label: 'Nệm', shortLabel: 'Nệm' },
  wardrobe: { icon: DoorClosed, label: 'Tủ quần áo', shortLabel: 'Tủ quần áo' },
  refrigerator: { icon: Refrigerator, label: 'Tủ lạnh', shortLabel: 'Tủ lạnh' },
  range_hood: { icon: AirVent, label: 'Máy hút mùi', shortLabel: 'Máy hút mùi' },
  sofa: { icon: Sofa, label: 'Sofa', shortLabel: 'Sofa' },
  car_parking: { icon: Car, label: 'Chỗ để ô tô', shortLabel: 'Chỗ để ô tô' },
  camera: { icon: Cctv, label: 'Camera an ninh', shortLabel: 'Camera' },
  security: { icon: ShieldCheck, label: 'Bảo vệ', shortLabel: 'Bảo vệ' },
  smart_lock: { icon: LockKeyhole, label: 'Khóa cửa điện tử', shortLabel: 'Khóa điện tử' },
  shared_laundry: { icon: Shirt, label: 'Khu giặt phơi chung', shortLabel: 'Giặt phơi' },
  terrace: { icon: Fence, label: 'Sân thượng', shortLabel: 'Sân thượng' },
  fire_safety: {
    icon: FireExtinguisher,
    label: 'Hệ thống phòng cháy chữa cháy',
    shortLabel: 'PCCC',
  },
  storefront: {
    icon: Store,
    label: 'Mặt tiền kinh doanh',
    shortLabel: 'Mặt tiền',
  },
  private_entrance: {
    icon: DoorOpen,
    label: 'Lối đi riêng biệt',
    shortLabel: 'Lối đi riêng',
  },
  private_restroom: {
    icon: Bath,
    label: 'Nhà vệ sinh riêng',
    shortLabel: 'WC riêng',
  },
  three_phase_power: {
    icon: Zap,
    label: 'Nguồn điện 3 pha',
    shortLabel: 'Điện 3 pha',
  },
};

const amenityAliases: Record<string, keyof typeof amenityDetails> = {
  'Mặt tiền': 'storefront',
  'Lối đi riêng': 'private_entrance',
  'WC riêng': 'private_restroom',
  'Điện 3 pha': 'three_phase_power',
  'Chỗ để xe': 'parking',
  'Wifi/Internet': 'wifi',
  'Chỗ để xe máy': 'parking',
  'Chỗ để ô tô': 'car_parking',
  'Máy lạnh': 'air_conditioner',
  Quạt: 'fan',
  Giường: 'bed',
  Nệm: 'mattress',
  'Tủ quần áo': 'wardrobe',
  'Bàn làm việc': 'desk',
  'Tủ lạnh': 'refrigerator',
  'Máy giặt': 'washing_machine',
  'Máy nước nóng': 'water_heater',
  'Bếp nấu': 'private_kitchen',
  'Máy hút mùi': 'range_hood',
  Sofa: 'sofa',
  'Thang máy': 'elevator',
  'Camera an ninh': 'camera',
  'Bảo vệ': 'security',
  'Khóa cửa điện tử': 'smart_lock',
  'Khu giặt phơi chung': 'shared_laundry',
  'Sân thượng': 'terrace',
  'Hệ thống phòng cháy chữa cháy': 'fire_safety',
  kitchen: 'private_kitchen',
  cctv: 'camera',
  laundry: 'shared_laundry',
  fire_extinguisher: 'fire_safety',
};

export function getAmenity(key: string) {
  if (Object.hasOwn(amenityDetails, key)) return amenityDetails[key as keyof typeof amenityDetails];
  if (Object.hasOwn(amenityAliases, key)) {
    const item = amenityDetails[amenityAliases[key]];
    return /^[a-z_]+$/.test(key) ? item : { ...item, label: key };
  }
  // Preserve display labels used by older published listings.
  return Object.values(amenityDetails).find(
    (item) => item.label === key || item.shortLabel === key,
  );
}

export type AmenityKey = keyof typeof amenityDetails;

export function hasAmenity(values: readonly string[], key: AmenityKey): boolean {
  const expected = amenityDetails[key];
  return values.some((value) => {
    if (value === key || amenityAliases[value] === key) return true;
    const resolved = getAmenity(value);
    return resolved?.shortLabel === expected.shortLabel;
  });
}
