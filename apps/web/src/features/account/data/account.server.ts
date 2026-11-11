import 'server-only';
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
  return {
    snapshotLabel: '',
    unreadCount: 0,
    unreadConversationIds: [],
    awaitingReplyCount: 0,
    confirmedCount: 0,
    pendingCount: 0,
    attention: [],
    conversations: [],
    viewings: [],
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
      snapshotAt: '1970-01-01T00:00:00.000Z',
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
