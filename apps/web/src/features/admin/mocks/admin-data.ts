import 'server-only';
import { AppointmentStatus, UserRole, type RentalListing } from '@dwell/types';
import type { AdminPreviewData, AdminSearch, AdminUser, ModerationState } from '../types';

const ids = [
  'USR-000741',
  'USR-000512',
  'USR-000455',
  'USR-000402',
  'USR-000204',
  'USR-000128',
  'USR-000317',
  'USR-000233',
  'USR-000341',
];
const names = [
  'Lê Hoàng Phúc',
  'Bùi Quốc Hưng',
  'Đặng Thùy Dương',
  'Võ Hoàng Nam',
  'Trần Thu Hà',
  'Nguyễn Minh Anh',
  'Lê Thị Mai',
  'Nguyễn Văn Hùng',
  'Phạm Quốc Dũng',
];
const initials = ['HP', 'QH', 'TD', 'HN', 'TH', 'MA', 'TM', 'VH', 'QD'];
const joined = [
  '2026-09-21',
  '2026-08-12',
  '2026-06-30',
  '2026-06-07',
  '2026-05-04',
  '2026-03-12',
  '2026-02-20',
  '2026-02-14',
  '2026-01-08',
];
const roles = [
  [UserRole.TENANT],
  [UserRole.LANDLORD],
  [UserRole.TENANT],
  [UserRole.LANDLORD],
  [UserRole.TENANT],
  [UserRole.TENANT, UserRole.LANDLORD],
  [UserRole.LANDLORD],
  [UserRole.TENANT, UserRole.LANDLORD],
  [UserRole.LANDLORD],
];
export const ADMIN_USER_IDS = ids;
export const ADMIN_LISTING_IDS = [
  'LST-000964',
  'LST-000952',
  'LST-000927',
  'LST-000978',
  'LST-000971',
  'LST-000983',
  'LST-000938',
  'LST-000943',
  'LST-000951',
  'LST-000902',
  'LST-000933',
  'LST-000925',
  'LST-000960',
  'LST-000884',
  'LST-000891',
  'LST-000860',
  'LST-000870',
];

export function createAdminPreview(rentals: RentalListing[]): AdminPreviewData {
  const searches: AdminSearch[] = [
    [
      '2026-10-22T21:14:00+07:00',
      'Quận 1, Quận 7',
      '4.000.000 – 8.000.000 đ',
      'Studio, Căn hộ dịch vụ',
    ],
    ['2026-10-20T09:32:00+07:00', 'Quận 1', '4.000.000 – 6.000.000 đ', 'Studio'],
    ['2026-10-17T19:48:00+07:00', 'Quận 3, Quận 10', 'Dưới 4.000.000 đ', 'Phòng trọ'],
    ['2026-10-12T12:05:00+07:00', 'TP. Thủ Đức', '8.000.000 – 12.000.000 đ', 'Căn hộ'],
    ['2026-10-08T20:40:00+07:00', 'Quận 7', '6.000.000 – 9.000.000 đ', 'Căn hộ dịch vụ'],
    ['2026-10-03T07:55:00+07:00', 'Quận 1', '4.000.000 – 5.500.000 đ', 'Studio'],
    ['2026-09-26T18:20:00+07:00', 'Quận Bình Thạnh', 'Dưới 3.500.000 đ', 'Phòng trọ'],
    ['2026-09-19T10:10:00+07:00', 'Quận 3', '5.000.000 – 7.000.000 đ', 'Studio'],
  ].map(([createdAt, area, budget, type], i) => ({
    id: `search-${i}`,
    createdAt,
    area,
    budget,
    type,
    filters: ['Diện tích từ 28 m²', 'Máy lạnh', 'Internet'],
    href: `/search?district=${encodeURIComponent(area.split(',')[0])}`,
  }));
  const users: AdminUser[] = ids.map((id, i) => ({
    id,
    fullName: names[i],
    displayName: i === 5 ? 'Minh Anh' : names[i],
    initials: initials[i],
    roles: roles[i],
    status: i === 1 || i === 3 ? 'suspended' : 'active',
    verification: i === 0 || i === 3 ? 'pending' : i === 2 ? 'unverified' : 'verified',
    email: `${['hoang.phuc', 'quochung', 'thuy.duong', 'hoang.nam', 'thu.ha', 'minhanh.nguyen', 'thi.mai', 'van.hung', 'quoc.dung'][i]}@…`,
    phone: i === 5 ? '09xx xxx 517' : `09xx xxx ${740 + i}`,
    joinedAt: `${joined[i]}T10:22:00+07:00`,
    lastActiveAt:
      i === 2
        ? null
        : `2026-10-${i === 0 ? '22' : i === 1 ? '19' : i === 3 ? '21' : '24'}T14:30:00+07:00`,
    verifiedAt:
      i === 5
        ? '2026-03-23T10:30:00+07:00'
        : i === 1 || i > 3
          ? `${joined[i]}T12:00:00+07:00`
          : undefined,
    savedRoomIds: roles[i].includes(UserRole.TENANT)
      ? rentals.slice(0, i === 5 ? 6 : 2).map((r) => r.id)
      : [],
    searches: roles[i].includes(UserRole.TENANT) ? searches.slice(0, i === 5 ? 8 : 2) : [],
  }));
  const statuses: ModerationState[] = [
    'pending',
    'pending',
    'pending',
    'pending',
    'pending',
    'pending',
    'changes_requested',
    'changes_requested',
    'changes_requested',
    'approved',
    'approved',
    'approved',
    'approved',
    'rejected',
    'rejected',
    'expired',
    'draft',
  ];
  const owners = [6, 3, 5, 8, 1, 6, 5, 1, 8, 5, 7, 6, 6, 5, 1, 5, 5];
  const titles = [
    'Studio gần ĐH Y Dược, Phường 14, Quận 10',
    'Phòng trọ gác lửng, hẻm xe máy Phường 4, Quận 3',
    'Căn hộ studio ban công, Phường 6, Quận 3',
    'Nhà nguyên căn 2 tầng, hẻm Phường 5, Quận 3',
    'Căn hộ 1PN full nội thất, Phường Tân Phong, Quận 7',
    'Phòng trọ ban công, Phường 25, Bình Thạnh',
    'Studio gần chợ Tân Định',
    'Căn hộ 1PN thoáng sáng tại Quận 7',
    'Phòng trọ khép kín, có cửa sổ',
    'Nhà nguyên căn 2 tầng, hẻm Phường 5, Quận 3',
    'Căn hộ 2PN ban công Đông Nam',
    'Studio mới, cách ga Metro 400 m',
    'Căn hộ dịch vụ 1PN, có thang máy',
    'Phòng trọ hẻm 42, Phường 4, Quận 3',
    'Studio ban công, Phường 6, Quận 3',
    'Căn hộ 1PN, Phường 8, Quận 3',
    'Studio ánh sáng tự nhiên tại Quận 3',
  ];
  const prices = [
    4200000, 3600000, 6900000, 16500000, 8400000, 3000000, 6200000, 7800000, 3500000, 16500000,
    10000000, 5600000, 7800000, 3900000, 6400000, 8200000, 4800000,
  ];
  const dates = [
    '21',
    '23',
    '24',
    '27',
    '30',
    '31',
    '23',
    '22',
    '20',
    '20',
    '08',
    '12',
    '18',
    '14',
    '05',
    '01',
    '24',
  ];
  const listings = ADMIN_LISTING_IDS.map((id, i) => {
    const title = titles[i];
    const roomId =
      title.startsWith('Studio') || title.includes('studio')
        ? 'studio-metro'
        : title.startsWith('Phòng trọ')
          ? 'phong-binh-thanh'
          : title.includes('2PN') || title.startsWith('Nhà nguyên căn')
            ? 'can-ho-an-phu'
            : 'can-ho-quan-7';
    const rental = rentals.find((r) => r.id === roomId) || rentals[0];
    const typeLabel = title.startsWith('Nhà nguyên căn')
      ? 'Nhà nguyên căn'
      : title.startsWith('Phòng trọ')
        ? 'Phòng trọ'
        : title.startsWith('Studio') || title.includes('studio')
          ? 'Studio'
          : rental.typeLabel;
    const areas = [
      'Phường 14, Quận 10',
      'Phường 4, Quận 3',
      'Phường 6, Quận 3',
      'Phường 5, Quận 3',
      'Phường Tân Phong, Quận 7',
      'Phường 25, Quận Bình Thạnh',
      'Phường Tân Định, Quận 1',
      'Phường Tân Phong, Quận 7',
      'Phường 4, Quận 3',
      'Phường 5, Quận 3',
      'Phường An Phú, TP. Thủ Đức',
      'Phường Bến Thành, Quận 1',
      'Phường Tân Phong, Quận 7',
      'Phường 4, Quận 3',
      'Phường 6, Quận 3',
      'Phường 8, Quận 3',
      'Phường 6, Quận 3',
    ];
    return {
      id,
      ownerId: ids[owners[i]],
      publicRoomId: rental.id,
      title: titles[i],
      image: rental.image,
      basePriceMonthly: prices[i],
      area: areas[i],
      areaSqm: rental.areaSqm,
      typeLabel,
      status: statuses[i],
      submittedAt: `2026-10-${dates[i]}T09:00:00+07:00`,
      submissionCount: i === 0 ? 2 : 1,
      inQueue: i < 15,
      description:
        'Không gian sáng thoáng, có khu vực bếp và nhà vệ sinh riêng. Chủ nhà cung cấp chi phí, tiện ích và điều kiện thuê để người tìm nhà cân nhắc trước khi hẹn xem.',
    };
  });
  const conversations = [
    'CHT-000833',
    'CHT-000864',
    'CHT-000841',
    'CHT-000876',
    'CHT-000857',
    'CHT-000880',
    'CHT-000889',
    'CHT-000893',
  ].map((id, i) => ({
    id,
    userId: ids[5],
    otherUserId: ids[[6, 2, 7, 0, 8, 4, 3, 1][i]],
    listingId: listings[[12, 2, 10, 6, 3, 9, 13, 15][i]].id,
    role: [0, 2, 4].includes(i) ? UserRole.TENANT : UserRole.LANDLORD,
    response: ([1, 4].includes(i) ? 'user' : i === 2 ? 'other' : 'none') as
      'user' | 'other' | 'none',
    createdAt: `2026-10-${12 + i}T10:12:00+07:00`,
    updatedAt: `2026-10-${25 - Math.floor(i / 2)}T10:12:00+07:00`,
  }));
  const extraConversations = Array.from({ length: 21 }, (_, i) => ({
    id: `CHT-EX-${i + 1}`,
    userId: ids[[0, 2, 4][i % 3]],
    otherUserId: ids[[1, 3, 6, 7, 8][i % 5]],
    listingId: listings[[4, 1, 0, 10, 3][i % 5]].id,
    role: UserRole.TENANT,
    response: 'none' as const,
    createdAt: '2026-10-01T09:00:00+07:00',
    updatedAt: '2026-11-01T09:00:00+07:00',
  }));
  // The other participant must be the owner of the referenced listing.
  extraConversations.forEach((c) => {
    c.otherUserId = listings.find((l) => l.id === c.listingId)!.ownerId;
  });
  return {
    users,
    listings,
    rentals,
    conversations: [...conversations, ...extraConversations],
    appointments: [
      ...extraConversations.map((c, i) => ({
        id: `APT-${String(4171 - i * 3).padStart(6, '0')}`,
        conversationId: c.id,
        scheduledAt:
          i === 0
            ? '2026-11-05T09:00:00+07:00'
            : i === 1
              ? '2026-11-04T15:00:00+07:00'
              : `2026-10-${String(29 - (i % 15)).padStart(2, '0')}T09:00:00+07:00`,
        status:
          i === 0
            ? AppointmentStatus.PENDING
            : [1, 3].includes(i)
              ? AppointmentStatus.CONFIRMED
              : i === 7
                ? AppointmentStatus.CANCELLED
                : AppointmentStatus.COMPLETED,
        proposedTime: i === 0,
      })),
      {
        id: 'APT-000233',
        conversationId: conversations[0].id,
        scheduledAt: '2026-10-25T10:00:00+07:00',
        status: AppointmentStatus.COMPLETED,
        proposedTime: false,
      },
      {
        id: 'APT-000239',
        conversationId: conversations[2].id,
        scheduledAt: '2026-11-08T15:00:00+07:00',
        status: AppointmentStatus.CONFIRMED,
        proposedTime: false,
      },
      {
        id: 'APT-000245',
        conversationId: conversations[4].id,
        scheduledAt: '2026-11-08T16:30:00+07:00',
        status: AppointmentStatus.PENDING,
        proposedTime: true,
      },
    ],
    notes: [
      {
        id: 'note-1',
        userId: ids[5],
        body: 'Người dùng gọi để hỏi cách tính phí gửi xe của tin LST-000562. Đã giải thích phí cố định 100.000 đ/tháng theo dữ liệu người đăng.',
        author: 'Nguyễn Thu Trang',
        createdAt: '2026-10-24T15:02:00+07:00',
      },
      {
        id: 'note-2',
        userId: ids[5],
        body: 'Đã gọi xác nhận số điện thoại trước khi ghi nhận yêu cầu xác minh.',
        author: 'Nguyễn Thu Trang',
        createdAt: '2026-03-18T10:30:00+07:00',
      },
    ],
    audit: [
      {
        id: 'audit-initial',
        userId: ids[5],
        action: 'Xác minh tài khoản',
        detail: 'Đã kiểm tra thông tin liên hệ trong dữ liệu mẫu.',
        author: 'Nguyễn Thu Trang',
        createdAt: '2026-03-23T10:30:00+07:00',
      },
    ],
    snapshot: '2026-11-03T09:20:00+07:00',
  };
}
