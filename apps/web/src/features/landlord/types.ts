import type { RoomViewingAppointment, RentalListingDetail } from '@dwell/types';
import type { ListingDraft } from './wizard/model';
import type { ContactMessage } from '@/features/account/types';
/** Preview can retain an undisclosed deposit without treating it as zero. */
export type ManagedRentalPreview = Omit<RentalListingDetail, 'depositAmount'> & {
  depositAmount: number | null;
};
/** Web preview status; deliberately separate from physical RoomStatus. */
export type ListingState = 'published' | 'pending' | 'draft' | 'hidden' | 'expired';
export interface ManagedListing {
  draft?: ListingDraft;
  id: string;
  room: ManagedRentalPreview;
  state: ListingState;
  views: number;
  issue?: 'fees' | 'photos';
}
export interface LandlordThread {
  id: string;
  roomId: string;
  name: string;
  initials: string;
  unread: boolean;
  messages: ContactMessage[];
  viewing?: Pick<RoomViewingAppointment, 'id' | 'scheduledAt' | 'status'>;
}
export interface LandlordData {
  listings: ManagedListing[];
  threads: LandlordThread[];
  snapshot: string;
}
