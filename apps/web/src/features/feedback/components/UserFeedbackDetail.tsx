'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useDemoSession } from '@/lib/demo-session';
import { Alert } from '@/components/ui/Alert';
import { EmptyState } from '@/components/ui/EmptyState';
import { Panel, DetailRows, WorkspaceField } from '@/components/ui/WorkspaceUI';
import { useToast } from '@/components/providers/ToastProvider';
import { useFeedback } from './FeedbackProvider';
import { FeedbackStatus } from './FeedbackStatus';
import { FEEDBACK_CATEGORIES, feedbackDate, feedbackIdentity } from '../config';
export function UserFeedbackDetail({ id, basePath }: { id: string; basePath: string }) {
  const { records, events, userUpdate } = useFeedback();
  const { session } = useDemoSession();
  const user = feedbackIdentity(session);
  const record = records.find((f) => f.id === id && f.userId === user?.id);
  const { notify } = useToast();
  const [body, setBody] = useState(''),
    [error, setError] = useState(''),
    [reopen, setReopen] = useState(false),
    [rating, setRating] = useState(0),
    [comment, setComment] = useState('');
  if (!record)
    return (
      <EmptyState
        title="Không tìm thấy phản hồi của bạn"
        description="Bản ghi không thuộc tài khoản hiện tại hoặc không có trong phiên xem mẫu."
        actions={
          <Link href={`${basePath}/mine`} className="ws-button">
            Về danh sách
          </Link>
        }
      />
    );
  const messages = events
    .filter((e) => e.recordId === id && e.kind === 'reply')
    .slice()
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const milestones = events
    .filter((e) => e.recordId === id && e.kind === 'status')
    .slice()
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  function update(kind: 'supplement' | 'reopen' | 'rate') {
    const error = userUpdate(
      id,
      kind,
      kind === 'rate' ? comment : body,
      rating || record?.satisfaction || undefined,
    );
    if (error) {
      setError(error);
      return;
    }
    setError('');
    setBody('');
    setReopen(false);
    notify({ message: 'Đã lưu cập nhật trong bản mẫu; không gửi thông báo thật.' });
  }
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_280px]">
      <div className="min-w-0 space-y-5">
        <Panel>
          <div className="space-y-3 border-b border-border p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-muted">
                {record.id} · {record.role === 'tenant' ? 'Bên đi thuê' : 'Bên cho thuê'}
              </p>
              <FeedbackStatus value={record.status} />
            </div>
            <h2 className="text-xl font-semibold">{record.subject}</h2>
          </div>
          <DetailRows
            rows={[
              [
                'Nhóm phản hồi',
                FEEDBACK_CATEGORIES[record.category as keyof typeof FEEDBACK_CATEGORIES],
              ],
              ['Ngày gửi', feedbackDate(record.createdAt)],
              ['Cập nhật gần nhất', feedbackDate(record.updatedAt)],
            ]}
          />
          <div className="space-y-4 border-t border-border p-5">
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Nội dung</h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-7">{record.description}</p>
            </section>
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
                Mong muốn hỗ trợ
              </h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-7">
                {record.expected || 'Chưa cung cấp'}
              </p>
            </section>
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
                Tệp minh chứng
              </h3>
              {record.attachments?.length ? (
                record.attachments.map((a) => (
                  <div key={a.name} className="mt-2 rounded-lg border border-border p-3">
                    <p className="text-sm">{a.name}</p>
                    <p className="mt-1 text-xs text-muted">
                      {a.type} · {a.size} · Metadata mẫu, chưa có tệp tải về.
                    </p>
                  </div>
                ))
              ) : (
                <p className="mt-2 text-sm text-muted">Không có tệp đính kèm.</p>
              )}
            </section>
          </div>
        </Panel>
        <Panel
          title="Trao đổi"
          action={<span className="text-xs text-muted">{messages.length} tin</span>}
        >
          <div className="space-y-4 p-5">
            {messages.length ? (
              messages.map((m) => (
                <article
                  key={m.id}
                  className={`rounded-lg border p-4 ${m.userId ? 'border-border' : 'border-border bg-slate-50'}`}
                >
                  <div className="flex flex-wrap justify-between gap-2 text-xs">
                    <strong>{m.userId ? 'Bạn' : 'Hỗ trợ DWELL'}</strong>
                    <span className="text-muted">{feedbackDate(m.at)}</span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7">{m.body}</p>
                </article>
              ))
            ) : (
              <p className="text-sm text-muted">Chưa có câu trả lời từ DWELL.</p>
            )}
            {record.status === 'closed' && (
              <Alert>Phản hồi đã đóng. Lịch sử trao đổi chỉ đọc.</Alert>
            )}
          </div>
          {(record.status === 'waiting_for_user' || (record.status === 'resolved' && reopen)) && (
            <form
              className="space-y-4 border-t border-border p-5"
              onSubmit={(e) => {
                e.preventDefault();
                update(record.status === 'waiting_for_user' ? 'supplement' : 'reopen');
              }}
            >
              <WorkspaceField
                label={
                  record.status === 'waiting_for_user'
                    ? 'Bổ sung thông tin cho DWELL *'
                    : 'Lý do mở lại *'
                }
                hint={
                  record.status === 'waiting_for_user'
                    ? 'Từ 20 đến 2.000 ký tự. Nội dung được ghi vào phản hồi này.'
                    : 'Từ 10 đến 1.000 ký tự. Lịch sử cũ được giữ nguyên.'
                }
                error={error}
              >
                <textarea
                  className="ws-input"
                  rows={4}
                  maxLength={record.status === 'waiting_for_user' ? 2000 : 1000}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                />
              </WorkspaceField>
              <button className="ws-button ws-button-primary">
                {record.status === 'waiting_for_user' ? 'Gửi bổ sung' : 'Gửi yêu cầu mở lại'}
              </button>
            </form>
          )}
          {record.status === 'resolved' && (
            <div className="space-y-5 border-t border-border p-5">
              <div>
                <p className="text-sm font-medium">Vấn đề chưa được giải quyết?</p>
                <button
                  className="ws-button mt-3"
                  onClick={() => {
                    setReopen((v) => !v);
                    setError('');
                  }}
                >
                  Vấn đề chưa được giải quyết
                </button>
              </div>
              <form
                className="space-y-4 rounded-lg border border-border p-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  update('rate');
                }}
              >
                <fieldset>
                  <legend className="mb-3 text-sm font-medium">
                    Bạn có hài lòng với cách DWELL xử lý phản hồi này không?
                  </legend>
                  <div className="flex flex-wrap gap-3">
                    {[
                      [5, 'Hài lòng'],
                      [3, 'Bình thường'],
                      [1, 'Chưa hài lòng'],
                    ].map(([value, label]) => (
                      <label key={value} className="flex items-center gap-2 text-sm">
                        <input
                          type="radio"
                          name={`rating-${id}`}
                          checked={(rating || record.satisfaction) === value}
                          onChange={() => setRating(Number(value))}
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <WorkspaceField label="Góp ý thêm" hint="Không bắt buộc · tối đa 500 ký tự.">
                  <textarea
                    className="ws-input"
                    rows={2}
                    maxLength={500}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                  />
                </WorkspaceField>
                {error && !reopen && <Alert tone="error">{error}</Alert>}
                <p className="text-xs text-muted">
                  {record.satisfaction
                    ? `Đã ghi nhận ${record.satisfaction}/5${record.satisfactionComment ? ` · ${record.satisfactionComment}` : ''}`
                    : 'Chưa có đánh giá.'}
                </p>
                <button className="ws-button">Lưu đánh giá</button>
              </form>
            </div>
          )}
        </Panel>
      </div>
      <aside className="space-y-5">
        <Panel title="Trạng thái xử lý">
          <ol className="space-y-4 p-4">
            {milestones.map((m) => (
              <li key={m.id} className="border-l-2 border-gold pl-3">
                <p className="text-sm font-medium">{m.title ?? 'Cập nhật trạng thái'}</p>
                <p className="mt-1 text-xs text-muted">{feedbackDate(m.at)}</p>
              </li>
            ))}
            {!milestones.length && <li className="text-sm text-muted">Chưa có mốc xử lý mới.</li>}
          </ol>
        </Panel>
        <Panel title="Tham chiếu liên quan">
          <div className="space-y-3 p-4">
            {record.refs?.length ? (
              record.refs.map((r) => (
                <div key={`${r.type}-${r.id}`} className="rounded-lg border border-border p-3">
                  <p className="text-[10px] text-muted">{r.type}</p>
                  <p className="mt-1 break-words text-xs font-medium">{r.id}</p>
                  <p className="mt-1 text-sm leading-6">
                    {r.href?.startsWith('/rooms/') ? (
                      <Link href={r.href} className="text-navy underline underline-offset-4">
                        {r.name} →
                      </Link>
                    ) : (
                      r.name
                    )}
                  </p>
                  <p className="mt-1 text-xs text-muted">{r.extra}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted">Không có bản ghi tham chiếu.</p>
            )}
          </div>
        </Panel>
        <Panel title="Người gửi">
          <div className="space-y-2 p-4 text-sm">
            <p className="font-medium">{record.senderName ?? user?.name}</p>
            <p className="break-words text-xs text-muted">{record.userId}</p>
            <p className="text-xs text-muted">
              Vai trò tại thời điểm gửi: {record.role === 'tenant' ? 'Bên đi thuê' : 'Bên cho thuê'}
              .
            </p>
          </div>
        </Panel>
      </aside>
    </div>
  );
}
