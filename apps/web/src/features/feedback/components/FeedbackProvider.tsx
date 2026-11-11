'use client';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { accessRequest, useSession } from '@/lib/auth-session';
import { feedbackIdentity, validateFeedback } from '../config';
import type { FeedbackPreview, FeedbackRecord, FeedbackSubmission, FeedbackEvent } from '../types';

interface FeedbackContext extends FeedbackPreview {
  loading: boolean;
  refresh: () => Promise<void>;
  create: (input: FeedbackSubmission) => Promise<{ id?: string; errors: Record<string, string> }>;
  userUpdate: (
    id: string,
    kind: 'supplement' | 'reopen' | 'rate',
    body: string,
    rating?: number,
  ) => Promise<string | null>;
  adminUpdate: (
    id: string,
    patch: Pick<FeedbackRecord, 'status' | 'priority' | 'assignee'>,
    body: string,
    kind: 'reply' | 'note' | 'status',
  ) => Promise<void>;
}

const Context = createContext<FeedbackContext | null>(null);

export function FeedbackProvider({
  initialData,
  children,
}: {
  initialData: FeedbackPreview;
  children: ReactNode;
}) {
  const [data, setData] = useState<FeedbackPreview>(initialData);
  const [loading, setLoading] = useState(true);
  const { session, ready } = useSession();
  const identity = feedbackIdentity(session);

  const refresh = useCallback(async () => {
    if (!session) {
      setLoading(false);
      return;
    }
    const response = await accessRequest<FeedbackPreview>('', 'GET', undefined, {
      resource: 'feedback',
      cache: false,
    });
    if (
      response.data &&
      Array.isArray(response.data.records) &&
      Array.isArray(response.data.events)
    ) {
      setData(response.data);
    }
    setLoading(false);
  }, [session]);

  useEffect(() => {
    if (!ready) return;
    queueMicrotask(() => {
      void refresh().catch(() => {
        setLoading(false);
      });
    });
  }, [ready, refresh]);

  async function create(input: FeedbackSubmission) {
    const errors = validateFeedback(input);
    if (!identity || !session) errors.session = 'Vui lòng đăng nhập trước khi gửi phản hồi.';
    if (Object.keys(errors).length || !identity || !session) return { errors };
    try {
      const response = await accessRequest<{
        record: FeedbackRecord;
        events: FeedbackEvent[];
      }>(
        '',
        'POST',
        {
          category: input.category,
          subject: input.subject.trim(),
          description: input.description.trim(),
          expected: input.expected.trim(),
          consent: input.consent,
          role: input.role ?? (session.role === 'LANDLORD' ? 'landlord' : 'tenant'),
          refs: input.refs,
        },
        { resource: 'feedback' },
      );
      const created = response.data;
      if (!created) return { errors: { session: 'Không thể lưu phản hồi.' } };
      setData((current) => ({
        ...current,
        snapshot: new Date().toISOString(),
        records: [created.record, ...current.records.filter((r) => r.id !== created.record.id)],
        events: [...created.events, ...current.events],
      }));
      return { id: created.record.id, errors: {} };
    } catch (error) {
      return {
        errors: {
          session: error instanceof Error ? error.message : 'Không thể gửi phản hồi.',
        },
      };
    }
  }

  async function userUpdate(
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
    try {
      const response = await accessRequest<{
        record: FeedbackRecord;
        events: FeedbackEvent[];
      }>(
        `/${id}`,
        'PATCH',
        { kind, body: body.trim(), ...(rating ? { rating } : {}) },
        { resource: 'feedback' },
      );
      const updated = response.data;
      if (!updated) return 'Không thể cập nhật phản hồi.';
      setData((current) => ({
        ...current,
        snapshot: new Date().toISOString(),
        records: current.records.map((f) => (f.id === id ? updated.record : f)),
        events: [...updated.events, ...current.events],
      }));
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : 'Không thể cập nhật phản hồi.';
    }
  }

  async function adminUpdate(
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
    const response = await accessRequest<{
      record: FeedbackRecord;
      events: FeedbackEvent[];
    }>(
      `/${id}/admin`,
      'PATCH',
      {
        status: patch.status,
        priority: patch.priority,
        assignee: patch.assignee,
        body: body.trim(),
        kind,
      },
      { resource: 'feedback' },
    );
    const updated = response.data;
    if (!updated) return;
    setData((current) => ({
      ...current,
      snapshot: new Date().toISOString(),
      records: current.records.map((f) => (f.id === id ? updated.record : f)),
      events: [...updated.events, ...current.events],
    }));
  }

  return (
    <Context.Provider
      value={{
        ...data,
        loading,
        refresh,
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
