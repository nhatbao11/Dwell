import 'server-only';

import type { RentalListingDetail, RentalPhoto } from '@dwell/types';
import { MOCK_RENTAL_LISTINGS } from './rental-listings';

// Explicit fixture facts also used by the temporary search adapter.
const MOCK_BEDROOM_COUNTS: Partial<Record<string, number>> = {
  'can-ho-quan-7': 1,
  'can-ho-an-phu': 2,
};
export function getMockBedroomCount(id: string): number | null {
  return MOCK_BEDROOM_COUNTS[id] ?? null;
}

const STUDIO_PHOTOS: RentalPhoto[] = [
  { ...MOCK_RENTAL_LISTINGS[0].image, id: 'living-room', category: 'LIVING' },
  {
    id: 'kitchen',
    category: 'KITCHEN',
    src: '/images/rooms/studio-kitchen.jpg',
    alt: 'Khu bếp nhỏ với tủ bếp và ánh sáng tự nhiên',
    credit: 'Huy Phan / Pexels',
  },
  {
    id: 'bedroom',
    category: 'LIVING',
    src: '/images/rooms/studio-loft-bedroom.jpg',
    alt: 'Khu vực ngủ trong không gian studio',
    credit: 'DOAN THANH BINH / Pexels',
  },
  {
    id: 'bathroom',
    category: 'BATHROOM',
    src: '/images/rooms/studio-bathroom.jpg',
    alt: 'Phòng tắm với thiết bị vệ sinh và gương',
    credit: 'Lisa Anna / Pexels',
  },
  {
    id: 'dining',
    category: 'LIVING',
    src: '/images/rooms/studio-dining.jpg',
    alt: 'Bàn ăn và khu sinh hoạt trong studio',
    credit: 'Nguyễn Thị Minh Nghi / Pexels',
  },
  {
    id: 'entrance',
    category: 'ENTRANCE',
    src: '/images/rooms/ben-thanh-alley.jpg',
    alt: 'Hẻm dân cư tại khu vực trung tâm thành phố',
    credit: 'Arina Dmitrieva / Pexels',
  },
];

/** No API yet: illustrative details only, with missing information kept explicit. */
export function getMockRoomDetail(id: string): RentalListingDetail | undefined {
  const listing = MOCK_RENTAL_LISTINGS.find((item) => item.id === id);
  if (!listing) return undefined;
  if (id === 'studio-ben-thanh')
    return {
      ...listing,
      gallery: STUDIO_PHOTOS,
      bedroomDescription: '1 gác lửng',
      furnishingDescription: 'Cơ bản',
      description: [
        'Phòng nằm trong hẻm xe máy, cách chợ Bến Thành khoảng 5 phút đi bộ. Tầng trệt là khu sinh hoạt gồm bàn ăn, bếp nhỏ và phòng tắm riêng; gác lửng dùng làm chỗ ngủ, có cửa sổ lấy sáng.',
        'Nội thất để lại gồm giường, tủ quần áo, máy lạnh và bình nóng lạnh. Không gian phù hợp với một người hoặc hai người ở ghép. Điện tính theo số kWh; nước, Internet và gửi xe tính theo bảng chi phí bên trên.',
      ],
      paymentTerms: 'Hằng tháng, trả trước',
      foreignTenantsAllowed: null,
      houseRules: ['Không hút thuốc trong phòng', 'Giữ yên tĩnh sau 23:00'],
      depositReturnPolicy:
        'Hoàn lại trong 30 ngày kể từ ngày bàn giao, khi phòng còn nguyên trạng và không vi phạm hợp đồng.',
      additionalAmenities: ['water_heater', 'private_kitchen', 'parking', 'desk', 'window'],
      unavailableAmenities: ['elevator'],
      areaImage: STUDIO_PHOTOS[5],
      advertiser: {
        displayName: 'Nguyễn Văn H.',
        roleLabel: 'Chủ nhà',
        maskedPhone: '09xx xxx 412',
        memberSince: '03/2026',
        activeListingsCount: 3,
      },
    };
  return {
    ...listing,
    gallery: [{ ...listing.image, id: `${listing.id}-cover`, category: 'LIVING' }],
    bedroomDescription: getMockBedroomCount(id) ? `${getMockBedroomCount(id)} phòng ngủ` : null,
    furnishingDescription: listing.amenities.includes('furnished') ? 'Đầy đủ nội thất' : null,
    description: [],
    paymentTerms: null,
    foreignTenantsAllowed: null,
    houseRules: [],
    depositReturnPolicy: null,
    additionalAmenities: [],
    unavailableAmenities: [],
    areaImage: null,
    advertiser: null,
  };
}
