import 'server-only';
import { AppointmentStatus } from '@dwell/types';
import type { LandlordThread, ListingState } from '../types';
export const LISTING_PREVIEWS: {
  id: string;
  state: ListingState;
  views: number;
  issue?: 'fees' | 'photos';
}[] = [
  { id: 'studio-ben-thanh', state: 'published', views: 48, issue: 'fees' },
  { id: 'studio-metro', state: 'published', views: 31 },
  { id: 'can-ho-an-phu', state: 'published', views: 12 },
  { id: 'can-ho-quan-7', state: 'pending', views: 0 },
  { id: 'phong-binh-thanh', state: 'draft', views: 0, issue: 'photos' },
  { id: 'phong-bach-khoa', state: 'expired', views: 96 },
];
export const LANDLORD_THREADS: LandlordThread[] = [
  {
    id: 'linh',
    viewing: {
      id: 'owner-viewing-linh',
      scheduledAt: '2026-11-08T15:00:00+07:00',
      status: AppointmentStatus.PENDING,
    },
    roomId: 'studio-ben-thanh',
    name: 'Chị Linh T.',
    initials: 'LT',
    unread: true,
    messages: [
      {
        id: 'l1',
        sender: 'tenant',
        text: 'Chào anh/chị, phòng còn trống không ạ? Mình muốn vào ở từ đầu tháng 11.',
        dayLabel: '24/10/2026',
        timeLabel: '09:12',
      },
      {
        id: 'l2',
        sender: 'owner',
        text: 'Chào bạn, phòng vẫn còn. Bạn dự định vào ở ngày nào?',
        dayLabel: '24/10/2026',
        timeLabel: '09:20',
      },
      {
        id: 'l3',
        sender: 'tenant',
        text: 'Dạ khoảng ngày 2/11 ạ. Anh/chị cho mình hỏi phí điện tính thế nào và có bớt cọc không?',
        dayLabel: '24/10/2026',
        timeLabel: '10:30',
      },
    ],
  },
  {
    id: 'mai',
    roomId: 'studio-metro',
    name: 'Chị Mai V.',
    initials: 'MV',
    unread: true,
    messages: [
      {
        id: 'm1',
        sender: 'tenant',
        text: 'Phòng còn trống từ đầu tháng 11 không ạ? Mình cần chuyển vào ngày 2/11.',
        dayLabel: '22/10/2026',
        timeLabel: '14:10',
      },
    ],
  },
  {
    id: 'dung',
    roomId: 'can-ho-an-phu',
    name: 'Anh Dũng P.',
    initials: 'DP',
    unread: true,
    messages: [
      {
        id: 'd1',
        sender: 'tenant',
        text: 'Căn này còn cho thuê không? Mình ở 3 người.',
        dayLabel: '22/10/2026',
        timeLabel: '11:00',
      },
    ],
  },
  {
    id: 'hong',
    roomId: 'studio-ben-thanh',
    name: 'Chị Hồng T.',
    initials: 'HT',
    unread: false,
    messages: [
      {
        id: 'h1',
        sender: 'tenant',
        text: 'Mình muốn xem phòng vào chiều thứ Bảy, khoảng 5 giờ.',
        dayLabel: '23/10/2026',
        timeLabel: '16:00',
      },
      {
        id: 'h2',
        sender: 'owner',
        text: 'Dạ vâng, bạn cho mình biết trước một ngày để mình sắp xếp nhé.',
        dayLabel: '23/10/2026',
        timeLabel: '16:10',
      },
    ],
  },
];
