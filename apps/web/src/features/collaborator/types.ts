import type { AppointmentStatus } from '@dwell/types';
/** Presentation models for the collaborator preview; authorization belongs to REST APIs. */
export type AssignmentState =
  'pending_acceptance' | 'active' | 'pending_verification' | 'completed' | 'declined' | 'cancelled';
export type Verification = 'pending' | 'verified' | 'changes' | 'rejected';
export type ContactKind =
  'not_contacted' | 'called_no_answer' | 'contacted' | 'callback' | 'no_need';
export interface AvailabilityDay {
  day: number;
  enabled: boolean;
  ranges: { from: string; to: string }[];
}
export interface CollaboratorProfile {
  id: string;
  userId: string;
  name: string;
  phone: string;
  areas: string[];
  approval: 'approved' | 'suspended';
  ready: boolean;
  activatedAt: string;
  availability: AvailabilityDay[];
  updatedAt: string;
}
export interface CollaboratorApplication {
  id: string;
  name: string;
  phone: string;
  email: string;
  areas: string[];
  availability: AvailabilityDay[];
  appliedAt: string;
  status: 'pending' | 'changes' | 'approved' | 'rejected';
  note: string | null;
  collaboratorId: string | null;
}
export interface RentalSupportRequest {
  status: 'open' | 'closed';
  id: string;
  tenantId: string;
  tenantName: string;
  phone: string;
  areas: string[];
  budgetMin: number;
  budgetMax: number;
  roomType: string;
  moveIn: string;
  consent: boolean;
  listingId: string | null;
}
export interface WorkReport {
  result: string;
  note: string;
  at: string;
  verification: Verification;
  adminNote: string;
  verifiedAt: string | null;
}
export interface Assignment {
  id: string;
  requestId: string;
  collaboratorId: string;
  assignedAt: string;
  acceptanceDeadline: string;
  contactDeadline: string;
  acceptedAt: string | null;
  endedAt: string | null;
  status: AssignmentState;
  progress: string;
  adminNote: string;
  contact: { kind: ContactKind; note: string; at: string; callbackAt: string | null } | null;
  report: WorkReport | null;
  revoked: boolean;
}
export interface GuidedViewing {
  id: string;
  assignmentId: string;
  listingId: string;
  area: string;
  at: string;
  status: AppointmentStatus;
  tenantConfirmed: boolean;
  landlordConfirmed: boolean;
  result: string | null;
  note: string;
  reportedAt: string | null;
  verification: Verification | null;
}
export interface CollaborationEvent {
  id: string;
  entityId: string;
  at: string;
  actor: string;
  title: string;
  note: string;
}
export type PreviewMode = 'data' | 'loading' | 'empty' | 'error';
export interface CollaborationData {
  snapshot: string;
  profiles: CollaboratorProfile[];
  applications: CollaboratorApplication[];
  requests: RentalSupportRequest[];
  assignments: Assignment[];
  viewings: GuidedViewing[];
  events: CollaborationEvent[];
}
