import 'server-only';
import { getViewingStatus } from '../config/viewing-status';
import type { AccountProfile } from '../types';

/** Temporary preview profile. Replace with the independent account REST API. */
export async function getAccountProfile(): Promise<AccountProfile> {
  return {
    fullName: 'Trần Thu Hà',
    initials: 'TH',
    emailLabel: 'thu.ha@…',
    phoneLabel: '09xx xxx 214',
    passwordUpdatedAt: '12/09/2026',
    sessionLabel: 'Chrome trên Windows · TP.HCM',
  };
}

export async function getAccountActivityData(): Promise<import('../types').AccountActivityData> {
  const { AppointmentStatus } = await import('@dwell/types');
  const { getRoomDetail } = await import('@/features/rentals/data/rentals.server');
  const { MOCK_OVERVIEW_VIEWINGS, OVERVIEW_SNAPSHOT } = await import('../mocks/overview');
  const { MOCK_CONTACT_THREADS: MOCK_OVERVIEW_CONVERSATIONS } = await import('../mocks/messages');
  const roomIds = [
    ...new Set(
      [...MOCK_OVERVIEW_CONVERSATIONS, ...MOCK_OVERVIEW_VIEWINGS].map((item) => item.roomId),
    ),
  ];
  const rooms = new Map(
    await Promise.all(roomIds.map(async (id) => [id, await getRoomDetail(id)] as const)),
  );
  const upcoming = MOCK_OVERVIEW_VIEWINGS.filter(
    (item) => new Date(item.scheduledAt).getTime() >= new Date(OVERVIEW_SNAPSHOT).getTime(),
  ).sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  const confirmed = upcoming.filter((item) => item.status === AppointmentStatus.CONFIRMED);
  const conversations = MOCK_OVERVIEW_CONVERSATIONS.map((item) => ({
    id: item.id,
    kind: item.kind,
    ownerName: item.ownerName,
    statusLabel: item.kind === 'reschedule' ? 'Đề xuất đổi lịch' : 'Tin nhắn mới',
    timeLabel: item.timeLabel,
    roomNote: item.roomNote,
    roomId: item.roomId,
    roomTitle: rooms.get(item.roomId)?.title || 'Tin đăng chưa có thông tin',
    content: item.content,
  }));
  const viewings: import('../types').OverviewActivity[] = upcoming.map((item) => ({
    id: item.id,
    kind: 'viewing',
    ownerName: item.ownerName,
    statusLabel:
      item.status === AppointmentStatus.CONFIRMED
        ? 'Lịch đã xác nhận'
        : getViewingStatus(item).label,
    timeLabel: item.timeLabel,
    roomId: item.roomId,
    roomTitle: rooms.get(item.roomId)?.title || 'Tin đăng chưa có thông tin',
    content:
      item.status === AppointmentStatus.CONFIRMED
        ? 'Lịch xem phòng đã được xác nhận trong dữ liệu mẫu.'
        : item.proposedChange
          ? 'Đề xuất đổi giờ đang chờ hai bên thống nhất; lịch mới chưa được xác nhận.'
          : 'Đang chờ chủ nhà xác nhận. Lịch này chưa được tính vào số lịch đã xác nhận.',
  }));
  const unreadIds = new Set(
    MOCK_OVERVIEW_CONVERSATIONS.filter((item) => item.unread).map((item) => item.id),
  );
  const nearestId = confirmed[0]?.id;
  return {
    snapshotLabel: '02/11/2026, 10:15',
    unreadCount: unreadIds.size,
    unreadConversationIds: [...unreadIds],
    awaitingReplyCount: MOCK_OVERVIEW_CONVERSATIONS.filter((item) => item.needsReply).length,
    confirmedCount: confirmed.length,
    pendingCount: upcoming.filter((item) => item.status === AppointmentStatus.PENDING).length,
    attention: [
      ...conversations.filter((item) => unreadIds.has(item.id)),
      ...viewings.filter((item) => item.id === nearestId),
    ],
    conversations,
    viewings,
  };
}

export async function getContactThreads(): Promise<import('../types').ContactThread[]> {
  const { MOCK_CONTACT_THREADS } = await import('../mocks/messages');
  const { MOCK_OVERVIEW_VIEWINGS } = await import('../mocks/overview');
  const { getRoomDetail } = await import('@/features/rentals/data/rentals.server');
  const threads = await Promise.all(
    MOCK_CONTACT_THREADS.map(async (thread) => {
      const room = await getRoomDetail(thread.roomId);
      if (!room) return undefined;
      return {
        ...thread,
        room: { id: room.id, title: room.title, basePriceMonthly: room.basePriceMonthly },
        viewing: MOCK_OVERVIEW_VIEWINGS.find((viewing) => viewing.roomId === room.id),
      };
    }),
  );
  return threads.filter((thread): thread is NonNullable<typeof thread> => thread !== undefined);
}

export async function getViewingAppointments(): Promise<
  import('../types').ViewingAppointmentsData
> {
  if (process.env.RENTALS_DATA_SOURCE !== 'preview') {
    return {
      items: [],
      snapshotAt: new Date().toISOString(),
    };
  }
  const { MOCK_OVERVIEW_VIEWINGS, OVERVIEW_SNAPSHOT } = await import('../mocks/overview');
  const { MOCK_CONTACT_THREADS } = await import('../mocks/messages');
  const { getRoomDetail } = await import('@/features/rentals/data/rentals.server');
  const results = await Promise.all(
    MOCK_OVERVIEW_VIEWINGS.map(async (item) => {
      const room = await getRoomDetail(item.roomId);
      if (!room) return undefined;
      return {
        ...item,
        room: {
          id: room.id,
          title: room.title,
          basePriceMonthly: room.basePriceMonthly,
          property: room.property,
        },
        conversationId: MOCK_CONTACT_THREADS.find((thread) => thread.roomId === item.roomId)?.id,
      };
    }),
  );
  return {
    items: results.filter((item): item is NonNullable<typeof item> => item !== undefined),
    snapshotAt: OVERVIEW_SNAPSHOT,
  };
}
