'use client';
import { createContext, useContext, type ReactNode } from 'react';
import { usePreviewMemory } from '@/lib/use-preview-memory';
import { useDemoSession } from '@/lib/demo-session';
import { feedbackIdentity, validateFeedback, USER_FEEDBACK_STATES } from '../config';
import type { FeedbackPreview, FeedbackRecord, FeedbackSubmission, FeedbackEvent } from '../types';
interface FeedbackContext extends FeedbackPreview {
  create: (input: FeedbackSubmission) => { id?: string; errors: Record<string, string> };
  userUpdate: (
    id: string,
    kind: 'supplement' | 'reopen' | 'rate',
    body: string,
    rating?: number,
  ) => string | null;
  adminUpdate: (
    id: string,
    patch: Pick<FeedbackRecord, 'status' | 'priority' | 'assignee'>,
    body: string,
    kind: 'reply' | 'note' | 'status',
  ) => void;
}
const Context = createContext<FeedbackContext | null>(null);
export function FeedbackProvider({
  initialData,
  children,
}: {
  initialData: FeedbackPreview;
  children: ReactNode;
}) {
  const [data, setData] = usePreviewMemory('feedback-preview', initialData);
  const { session } = useDemoSession();
  const identity = feedbackIdentity(session);
  function event(
    recordId: string,
    body: string,
    kind: FeedbackEvent['kind'],
    author: string,
    title?: string,
    userId?: string,
  ): FeedbackEvent {
    return {
      id: crypto.randomUUID(),
      recordId,
      at: data.snapshot,
      body,
      kind,
      author,
      title,
      userId,
    };
  }
  function create(input: FeedbackSubmission) {
    const errors = validateFeedback(input);
    if (!identity || !session)
      errors.session = 'Vui lòng mở phiên trải nghiệm trước khi gửi phản hồi.';
    if (Object.keys(errors).length || !identity || !session) return { errors };
    const id = `FB-${data.snapshot.slice(0, 10).replaceAll('-', '')}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const record: FeedbackRecord = {
      id,
      userId: identity.id,
      senderName: identity.name,
      role: session.role === 'LANDLORD' ? 'landlord' : 'tenant',
      category: input.category,
      subject: input.subject.trim(),
      description: input.description.trim(),
      expected: input.expected.trim(),
      status: 'new',
      priority: 'normal',
      assignee: '',
      createdAt: data.snapshot,
      updatedAt: data.snapshot,
      resolvedAt: null,
      satisfaction: null,
      referenceId: null,
      refs: input.refs,
      attachments: [],
    };
    setData((d) => ({
      ...d,
      records: [record, ...d.records],
      events: [
        event(id, 'Bạn gửi phản hồi', 'status', identity.name, 'Bạn gửi phản hồi', identity.id),
        ...d.events,
      ],
    }));
    return { id, errors: {} };
  }
  function userUpdate(
    id: string,
    kind: 'supplement' | 'reopen' | 'rate',
    body: string,
    rating?: number,
  ) {
    const record = data.records.find((f) => f.id === id);
    if (!identity || !record || record.userId !== identity.id)
      return 'Không tìm thấy phản hồi thuộc tài khoản hiện tại.';
    if (kind === 'supplement' && record.status !== 'waiting_for_user')
      return 'Phản hồi hiện không chờ bổ sung thông tin.';
    if ((kind === 'reopen' || kind === 'rate') && record.status !== 'resolved')
      return 'Thao tác chỉ áp dụng với phản hồi đã giải quyết.';
    if (kind === 'supplement' && (body.trim().length < 20 || body.length > 2000))
      return 'Thông tin bổ sung cần từ 20 đến 2.000 ký tự.';
    if (kind === 'reopen' && (body.trim().length < 10 || body.length > 1000))
      return 'Lý do mở lại cần từ 10 đến 1.000 ký tự.';
    if (kind === 'rate' && (![1, 3, 5].includes(rating ?? 0) || body.length > 500))
      return 'Chọn mức hài lòng; góp ý tối đa 500 ký tự.';
    const title =
      kind === 'supplement'
        ? 'Bạn bổ sung thông tin'
        : kind === 'reopen'
          ? 'Bạn yêu cầu mở lại phản hồi'
          : 'Bạn đánh giá kết quả hỗ trợ';
    setData((d) => ({
      ...d,
      records: d.records.map((f) =>
        f.id === id
          ? {
              ...f,
              updatedAt: data.snapshot,
              ...(kind === 'reopen'
                ? { status: 'in_progress' as const, resolvedAt: null }
                : kind === 'rate'
                  ? {
                      satisfaction: rating!,
                      satisfactionComment: body.trim(),
                      satisfactionAt: data.snapshot,
                    }
                  : {}),
            }
          : f,
      ),
      events: [
        ...(kind === 'rate'
          ? []
          : [event(id, body.trim(), 'reply', identity.name, undefined, identity.id)]),
        event(id, title, 'status', identity.name, title, identity.id),
        ...d.events,
      ],
    }));
    return null;
  }
  function adminUpdate(
    id: string,
    patch: Pick<FeedbackRecord, 'status' | 'priority' | 'assignee'>,
    body: string,
    kind: 'reply' | 'note' | 'status',
  ) {
    const record = data.records.find((f) => f.id === id);
    if (
      !record ||
      record.status === 'closed' ||
      (patch.status === 'closed' && record.status !== 'resolved') ||
      body.trim().length < 10
    )
      return;
    const changed = patch.status !== record.status;
    setData((d) => ({
      ...d,
      records: d.records.map((f) =>
        f.id === id
          ? {
              ...f,
              ...patch,
              updatedAt: data.snapshot,
              resolvedAt:
                patch.status === 'resolved'
                  ? (f.resolvedAt ?? data.snapshot)
                  : patch.status === 'closed'
                    ? f.resolvedAt
                    : null,
            }
          : f,
      ),
      events: [
        event(id, body.trim(), kind, 'DWELL'),
        ...(changed
          ? [
              event(
                id,
                USER_FEEDBACK_STATES[patch.status],
                'status',
                'DWELL',
                USER_FEEDBACK_STATES[patch.status],
              ),
            ]
          : []),
        ...d.events,
      ],
    }));
  }
  return (
    <Context.Provider
      value={{
        ...data,
        references:
          identity?.id === 'USR-000204'
            ? data.references
            : data.references.filter((r) => r.type === 'LISTING' || r.type === 'FEATURE'),
        create,
        userUpdate,
        adminUpdate,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useFeedback() {
  const c = useContext(Context);
  if (!c) throw new Error('FeedbackProvider is required');
  return c;
}
