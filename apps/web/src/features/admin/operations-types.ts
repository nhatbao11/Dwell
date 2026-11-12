/** Web preview models. Replace their data source with authorized REST DTOs when available. */
export type PackageState = 'draft' | 'active' | 'stopped';
export type Audience = 'landlord' | 'tenant';
export type BenefitKind = 'listing' | 'featured' | 'consultation' | 'support';
export interface PackageBenefit {
  id: string;
  kind: BenefitKind;
  quantity: number;
  days: number;
  condition: string;
  description: string;
}
export interface ServicePackage {
  id: string;
  name: string;
  reference: string;
  audience: Audience;
  group: string;
  description: string;
  free: boolean;
  price: number;
  duration: number;
  startsOn: string;
  endsOn: string;
  benefits: PackageBenefit[];
  once: boolean;
  conditions: string;
  displayName: string;
  badge: string;
  details: string;
  highlights: string[];
  order: number;
  status: PackageState;
}
export interface Subscription {
  id: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  userPhone?: string;
  packageId: string;
  packageName: string;
  price: number;
  createdAt: string;
  startsAt: string | null;
  endsAt: string | null;
  status: 'active' | 'pending' | 'expired';
  benefits: PackageBenefit[];
  remaining: number;
}
export interface ServiceUserSummary {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  roles: string[];
}
export type PaymentState = 'paid' | 'pending' | 'verifying' | 'reconcile' | 'expired' | 'cancelled';
export type ActivationState = 'active' | 'pending' | 'processing' | 'error' | 'none';
export interface ServiceOrder {
  id: string;
  paymentId: string;
  userId: string;
  packageId: string;
  packageName: string;
  amount: number;
  received: number | null;
  refunded: number;
  createdAt: string;
  paidAt: string | null;
  payment: PaymentState;
  activation: ActivationState;
  method: string;
  issue: string | null;
  handling: string;
}
export type IssuanceState = 'scheduled' | 'sending' | 'waiting' | 'unissued' | 'issued' | 'error';
export interface InvoiceRequest {
  id: string;
  orderId: string;
  userId: string;
  amount: number;
  createdAt: string;
  expectedAt: string | null;
  issuedAt: string | null;
  issuance: IssuanceState;
  buyer: 'individual' | 'business';
  issue: string | null;
  priority: 'low' | 'normal' | 'high';
  handling: string;
  correction: 'none' | 'pending' | 'processing';
  provider: 'system' | 'manual';
}
export type { FeedbackState, Priority, FeedbackRecord } from '../feedback/types';
export interface OperationEvent {
  id: string;
  recordId: string;
  at: string;
  author: string;
  kind: 'note' | 'reply' | 'status';
  body: string;
}
export interface AppointmentCare {
  appointmentId: string;
  createdAt: string;
  occurredAt: string | null;
  outcome: 'unknown' | 'success' | 'unsuccessful';
  assignee: string;
  done: boolean;
}
export interface ListingReviewDraft {
  groups: ('unchecked' | 'pass' | 'changes')[];
  note: string;
}
export interface OperationsData {
  packages: ServicePackage[];
  subscriptions: Subscription[];
  orders: ServiceOrder[];
  invoices: InvoiceRequest[];
  care: AppointmentCare[];
  events: OperationEvent[];
  reviews: Record<string, ListingReviewDraft>;
}
