import type {
  ConversationSummary,
  OwnerListing,
  RentalListingDetail,
  ViewingAppointment,
} from '@dwell/types';
import type { ListingDraft } from './wizard/model';
import type { ContactMessage } from '@/features/account/types';
/** Preview can retain an undisclosed deposit without treating it as zero. */
export type ManagedRentalPreview = Omit<RentalListingDetail, 'depositAmount'> & {
  depositAmount: number | null;
};
/** Web preview status; deliberately separate from physical RoomStatus. */
export type ListingState =
  | 'published'
  | 'uploading'
  | 'processing'
  | 'pending'
  | 'approved'
  | 'draft'
  | 'hidden'
  | 'expired';
export interface ManagedListing {
  version?: number;
  server?: OwnerListing;
  draft?: ListingDraft;
  id: string;
  room: ManagedRentalPreview;
  state: ListingState;
  views: number;
  issue?: 'fees' | 'photos' | 'moderation';
}
export interface LandlordThread {
  id: string;
  listingId?: string;
  roomId: string;
  physicalRoomId?: string;
  listing?: ConversationSummary['listing'];
  name: string;
  initials: string;
  unread: boolean;
  unreadCount?: number;
  needsReply?: boolean;
  lastMessageAt?: string;
  counterpartLastReadAt?: string | null;
  lastMessageFromSelf?: boolean;
  previewText?: string;
  messages: ContactMessage[];
  viewing?: Partial<ViewingAppointment> & Pick<ViewingAppointment, 'id' | 'scheduledAt' | 'status'>;
  viewings?: (Partial<ViewingAppointment> &
    Pick<ViewingAppointment, 'id' | 'scheduledAt' | 'status'>)[];
}
export interface LandlordData {
  listings: ManagedListing[];
  threads: LandlordThread[];
  appointments?: ViewingAppointment[];
  snapshot: string;
}
