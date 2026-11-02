import 'server-only';

import type { SavedListingItem, SavedSearchItem } from '../types';
import { MOCK_RENTAL_LISTINGS } from './rental-listings';

export const MOCK_SAVED_LISTINGS: SavedListingItem[] = [
  {
    id: 'studio-ben-thanh',
    listing:
      MOCK_RENTAL_LISTINGS.find((item) => item.id === 'studio-ben-thanh') ??
      MOCK_RENTAL_LISTINGS[0],
    imageUrl:
      'https://images.pexels.com/photos/9877451/pexels-photo-9877451.jpeg?auto=compress&cs=tinysrgb&w=800&q=80',
    savedAt: '18/10/2026',
    fixedCostMonthly: 5000000,
    costNote: 'Chưa gồm điện theo sử dụng.',
    changeAlert: {
      type: 'price_increased',
      message: 'Giá đã tăng từ 4.300.000 đ. Cập nhật 24/10.',
    },
    defaultCompare: true,
  },
  {
    id: 'studio-metro',
    listing:
      MOCK_RENTAL_LISTINGS.find((item) => item.id === 'studio-metro') ?? MOCK_RENTAL_LISTINGS[5],
    imageUrl:
      'https://images.pexels.com/photos/21006140/pexels-photo-21006140.jpeg?auto=compress&cs=tinysrgb&w=800&q=80',
    savedAt: '18/10/2026',
    fixedCostMonthly: 6100000,
    costNote: 'Chưa có thông tin phí khác.',
    hasUnknownFeeIcon: true,
    changeAlert: {
      type: 'fee_added',
      message: 'Chủ nhà vừa bổ sung phí quản lý. Cập nhật 22/10.',
    },
    defaultCompare: true,
  },
  {
    id: 'can-ho-quan-7',
    listing:
      MOCK_RENTAL_LISTINGS.find((item) => item.id === 'can-ho-quan-7') ?? MOCK_RENTAL_LISTINGS[2],
    imageUrl:
      'https://images.pexels.com/photos/16648032/pexels-photo-16648032.png?auto=compress&cs=tinysrgb&w=800&q=80',
    savedAt: '12/10/2026',
    fixedCostMonthly: 8250000,
    costNote: 'Đã gồm phí quản lý và internet.',
    changeAlert: {
      type: 'no_change',
      message: 'Không có thay đổi nào kể từ lần bạn lưu.',
    },
    defaultCompare: false,
  },
];

export const MOCK_SAVED_SEARCHES: SavedSearchItem[] = [
  {
    id: 'saved-search-1',
    title: 'Quận 1, studio và căn hộ dịch vụ',
    savedAt: '18/10/2026',
    filters: ['Studio', 'Căn hộ dịch vụ', '3.000.000 – 6.000.000 đ', 'Từ 25 m²', 'Có máy lạnh'],
    searchHref:
      '/search?district=Quận 1&types=Studio&types=Căn hộ dịch vụ&minPrice=3000000&maxPrice=6000000&minArea=25&amenities=air_conditioner',
    notificationsEnabled: true,
  },
  {
    id: 'saved-search-2',
    title: 'TP. Thủ Đức, căn hộ từ 2 phòng ngủ',
    savedAt: '02/10/2026',
    filters: [
      'Căn hộ',
      '8.000.000 – 15.000.000 đ',
      '2 phòng ngủ trở lên',
      'Có thang máy',
      'Nội thất đầy đủ',
    ],
    searchHref:
      '/search?district=TP. Thủ Đức&propertyType=APARTMENT&typeLabel=Căn hộ&minPrice=8000000&maxPrice=15000000&bedrooms=2&amenities=elevator&amenities=furnished',
    notificationsEnabled: false,
  },
];
