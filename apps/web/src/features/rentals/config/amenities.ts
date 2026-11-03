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
} from '@/components/ui/icons';

export const amenityDetails = {
  wifi: { icon: Wifi, label: 'Internet trong phòng', shortLabel: 'Internet' },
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
};

export function getAmenity(key: string) {
  return amenityDetails[key as keyof typeof amenityDetails];
}
