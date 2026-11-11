export type FeedbackState = 'new' | 'in_progress' | 'waiting_for_user' | 'resolved' | 'closed';
export type Priority = 'low' | 'normal' | 'high' | 'urgent';
export interface FeedbackRecord {
  id: string;
  userId: string;
  role: 'tenant' | 'landlord';
  category: string;
  subject: string;
  description: string;
  expected: string;
  status: FeedbackState;
  priority: Priority;
  assignee: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  satisfaction: number | null;
  referenceId: string | null;
  senderName?: string;
  refs?: FeedbackReference[];
  attachments?: { name: string; type: string; size: string }[];
  satisfactionComment?: string;
  satisfactionAt?: string;
}

export interface FeedbackReference {
  type: string;
  id: string;
  name: string;
  extra: string;
  href?: string;
}
export interface FeedbackEvent {
  id: string;
  recordId: string;
  at: string;
  author: string;
  kind: 'note' | 'reply' | 'status';
  body: string;
  userId?: string;
  title?: string;
}
export interface FeedbackPreview {
  records: FeedbackRecord[];
  events: FeedbackEvent[];
  references: FeedbackReference[];
  snapshot: string;
}
export interface FeedbackSubmission {
  category: string;
  subject: string;
  description: string;
  expected: string;
  consent: boolean;
  role?: 'tenant' | 'landlord';
  refs: FeedbackReference[];
}
