import type { User } from '@dwell/types';

/** Presentation model: masked contact values are not authentication credentials. */
export interface AccountProfile extends Pick<User, 'fullName'> {
  initials: string;
  emailLabel: string;
  phoneLabel: string;
  passwordUpdatedAt: string;
  sessionLabel: string;
}

export interface OverviewConversation {
  id: string;
  roomId: string;
  ownerName: string;
  unread: boolean;
  unreadCount?: number;
  needsReply: boolean;
  kind: 'message' | 'reschedule';
  timeLabel: string;
  roomNote?: string;
  content: string;
}
export interface OverviewViewing extends Pick<
  import('@dwell/types').RoomViewingAppointment,
  'id' | 'roomId' | 'scheduledAt' | 'status'
> {
  listingId?: string;
  physicalRoomId?: string;
  proposedById?: string;
  version?: number;
  communicationStatus?: import('@dwell/types').ViewingAppointmentStatus;
  note?: string;
  createdAt?: string;
  ownerName: string;
  ownerRoleLabel?: string;
  proposedChange?: { originalTimeLabel: string; proposedTimeLabel: string };
  timeLabel: string;
}
export interface OverviewActivity {
  id: string;
  kind: 'message' | 'reschedule' | 'viewing';
  ownerName: string;
  statusLabel: string;
  timeLabel: string;
  roomId: string;
  roomTitle: string;
  roomNote?: string;
  content: string;
}
export interface AccountActivityData {
  snapshotLabel: string;
  unreadCount: number;
  unreadConversationIds: string[];
  awaitingReplyCount: number;
  confirmedCount: number;
  pendingCount: number;
  attention: OverviewActivity[];
  conversations: OverviewActivity[];
  viewings: OverviewActivity[];
}

export interface ContactMessage {
  id: string;
  sender: 'tenant' | 'owner';
  text: string;
  dayLabel: string;
  timeLabel: string;
  createdAt?: string;
  delivery?: 'preview';
  isNew?: boolean;
}
export interface ContactThreadSource extends OverviewConversation {
  counterpartLastReadAt?: string | null;
  lastMessageAt?: string;
  lastMessageFromSelf?: boolean;
  ownerInitials: string;
  ownerRoleLabel?: 'Chủ nhà' | 'Người thuê';
  listTimeLabel: string;
  messages: ContactMessage[];
}
export interface ContactThread extends ContactThreadSource {
  room: Pick<
    import('@dwell/types').RentalListing,
    'id' | 'title' | 'basePriceMonthly' | 'priceLabel'
  > & {
    areaSqm?: number;
    image?: import('@dwell/types').RentalListingImage;
    property?: import('@dwell/types').RentalListing['property'];
    locationLabel?: string;
    isActive?: boolean;
  };
  viewing?: OverviewViewing;
  viewings?: OverviewViewing[];
}

export interface ViewingAppointmentItem extends OverviewViewing {
  note?: string;
  room: Pick<
    import('@dwell/types').RentalListing,
    'id' | 'title' | 'basePriceMonthly' | 'priceLabel' | 'property'
  >;
  conversationId?: string;
}
export interface ViewingAppointmentsData {
  items: ViewingAppointmentItem[];
  snapshotAt: string;
}
export type ViewingFilter = 'all' | 'upcoming' | 'pending' | 'completed' | 'cancelled';
