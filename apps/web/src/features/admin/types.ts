import type { AppointmentStatus, RentalListing, UserRole } from '@dwell/types';

export type VerificationState = 'verified' | 'pending' | 'unverified';
export type ModerationState =
  'pending' | 'changes_requested' | 'approved' | 'rejected' | 'expired' | 'draft';
export interface AdminUser {
  id: string;
  fullName: string;
  displayName: string;
  initials: string;
  roles: UserRole[];
  status: 'active' | 'suspended';
  verification: VerificationState;
  email: string;
  phone: string;
  joinedAt: string;
  lastActiveAt: string | null;
  verifiedAt?: string;
  city?: string;
  introduction?: string;
  savedRoomIds: string[];
  searches: AdminSearch[];
}
export interface AdminSearch {
  id: string;
  createdAt: string;
  area: string;
  budget: string;
  type: string;
  filters: string[];
  href: string;
}
export interface AdminListing extends Pick<RentalListing, 'title' | 'image' | 'basePriceMonthly'> {
  id: string;
  ownerId: string;
  publicRoomId: string;
  area: string;
  areaSqm: number;
  typeLabel: string;
  status: ModerationState;
  submittedAt: string;
  submissionCount: number;
  inQueue: boolean;
  description: string;
}
export interface AdminConversation {
  id: string;
  userId: string;
  otherUserId: string;
  listingId: string;
  role: UserRole;
  response: 'none' | 'user' | 'other';
  createdAt: string;
  updatedAt: string;
}
export interface AdminAppointment {
  id: string;
  conversationId: string;
  scheduledAt: string;
  status: AppointmentStatus;
  proposedTime: boolean;
}
export interface AdminNote {
  id: string;
  userId: string;
  body: string;
  author: string;
  createdAt: string;
}
export interface AdminAuditEntry {
  id: string;
  userId: string;
  listingId?: string;
  action: string;
  detail: string;
  author: string;
  createdAt: string;
}
export interface AdminPreviewData {
  users: AdminUser[];
  listings: AdminListing[];
  rentals: RentalListing[];
  conversations: AdminConversation[];
  appointments: AdminAppointment[];
  notes: AdminNote[];
  audit: AdminAuditEntry[];
  snapshot: string;
}
