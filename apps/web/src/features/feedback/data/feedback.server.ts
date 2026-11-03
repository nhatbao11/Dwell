import 'server-only';
import { getAdminFeedbackFixtures } from '@/features/admin/data/admin.server';
import { USER_FEEDBACK_REFERENCE } from '../mocks/reference-data';
import type { FeedbackPreview, FeedbackRecord, FeedbackEvent } from '../types';
/** Preview fixtures only. Use authorized, paginated REST endpoints for real records. */
export async function getFeedbackPreview(): Promise<FeedbackPreview> {
  const legacy = await getAdminFeedbackFixtures();
  const source = USER_FEEDBACK_REFERENCE;
  const current: FeedbackRecord[] = source.FEEDBACKS.map((f) => ({
    id: f.id,
    userId: 'USR-000204',
    senderName: 'Trần Thu Hà',
    role: f.submittedRole === 'LANDLORD' ? 'landlord' : 'tenant',
    category: f.category === 'deposit' ? 'transaction' : f.category,
    subject: f.subject,
    description: f.description,
    expected: f.expected,
    status: f.status as FeedbackRecord['status'],
    priority: 'normal',
    assignee: 'Nguyễn Thu Trang',
    createdAt: f.createdAt,
    updatedAt: f.updatedAt,
    resolvedAt: ['resolved', 'closed'].includes(f.status) ? f.updatedAt : null,
    satisfaction: f.satisfaction
      ? { satisfied: 5, neutral: 3, unsatisfied: 1 }[
          f.satisfaction.rating as 'satisfied' | 'neutral' | 'unsatisfied'
        ]
      : null,
    satisfactionComment: f.satisfaction?.comment,
    refs: f.refs,
    attachments: f.attachments,
    referenceId: null,
  }));
  const ids = new Set(current.map((f) => f.id));
  const events: FeedbackEvent[] = source.FEEDBACKS.flatMap((f) => [
    ...f.messages.map((m, i) => ({
      id: `message-${f.id}-${i}`,
      recordId: f.id,
      at: m.at,
      author: m.from === 'dwell' ? 'DWELL' : 'Trần Thu Hà',
      kind: 'reply' as const,
      body: m.text,
      userId: m.from === 'dwell' ? undefined : 'USR-000204',
    })),
    ...f.events.map((e, i) => ({
      id: `status-${f.id}-${i}`,
      recordId: f.id,
      at: e.at,
      author: 'Hệ thống',
      kind: 'status' as const,
      body: e.label,
      title: e.label,
    })),
    {
      id: `note-${f.id}`,
      recordId: f.id,
      at: f.createdAt,
      author: 'Nguyễn Thu Trang',
      kind: 'note' as const,
      body: 'Ghi chú nội bộ: đối chiếu bản ghi liên quan trước khi trả lời.',
    },
  ]);
  return {
    records: [
      ...current,
      ...legacy.feedback
        .filter((f) => !ids.has(f.id))
        .map((f) => ({ ...f, userId: f.userId === 'USR-000204' ? 'USR-000741' : f.userId })),
    ],
    events: [...events, ...legacy.events.filter((e) => !ids.has(e.recordId))],
    references: [...source.LISTINGS, ...source.OBJECTS, ...source.FEATURES],
    snapshot: '2026-11-03T09:20:00+07:00',
  };
}
