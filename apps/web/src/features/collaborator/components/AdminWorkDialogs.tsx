'use client';
import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { useToast } from '@/components/providers/ToastProvider';
import { WorkspaceDialog } from '@/components/ui/WorkspaceUI';
import { useCollaboration } from './CollaborationProvider';
import { Field } from './CollaborationUI';
import { activeAssignment, budget, formatDate } from '../config';
import type { CollaborationAction } from '../preview-transitions';
import type { Assignment } from '../types';
export function AdminDecisionDialog({
  title,
  action,
  onClose,
}: {
  title: string;
  action: CollaborationAction;
  onClose: () => void;
}) {
  const { run } = useCollaboration();
  const { notify } = useToast();
  const [note, setNote] = useState(''),
    [error, setError] = useState('');
  return (
    <WorkspaceDialog open title={title} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const updated = 'note' in action ? { ...action, note } : action;
          const error = run(updated);
          if (error) {
            setError(error);
            return;
          }
          notify({ message: 'Đã ghi nhận quyết định quản trị trong bản mẫu.' });
          onClose();
        }}
      >
        <Alert>
          Quyết định được ghi vào lịch sử mẫu; không tạo giao dịch tài chính hoặc xác nhận lịch thay
          người dùng.
        </Alert>
        <Field label="Lý do / nhận xét *">
          <textarea
            className="ws-input"
            rows={4}
            maxLength={2000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex justify-end gap-2">
          <button type="button" className="ws-button" onClick={onClose}>
            Hủy
          </button>
          <button className="ws-button ws-button-primary">Xác nhận quyết định</button>
        </div>
      </form>
    </WorkspaceDialog>
  );
}
export function AssignWorkDialog({
  requestId,
  replaces,
  onClose,
}: {
  requestId?: string;
  replaces?: Assignment;
  onClose: () => void;
}) {
  const { requests, profiles, assignments, snapshot, run } = useCollaboration();
  const { notify } = useToast();
  const eligible = requests.filter(
    (r) =>
      r.status === 'open' &&
      r.consent &&
      (!assignments.some((a) => a.requestId === r.id && activeAssignment(a)) ||
        r.id === replaces?.requestId),
  );
  const [request, setRequest] = useState(replaces?.requestId ?? requestId ?? eligible[0]?.id ?? ''),
    [profileId, setProfileId] = useState(''),
    [accept, setAccept] = useState('2026-11-03T18:00'),
    [contact, setContact] = useState('2026-11-04T18:00'),
    [note, setNote] = useState(''),
    [error, setError] = useState('');
  const req = requests.find((r) => r.id === request);
  const available = profiles.filter(
    (p) =>
      p.approval === 'approved' &&
      p.ready &&
      p.id !== replaces?.collaboratorId &&
      req?.areas.some((a) => p.areas.includes(a)),
  );
  return (
    <WorkspaceDialog
      open
      wide
      title={replaces ? 'Chuyển giao phân công' : 'Phân công cộng tác viên'}
      onClose={onClose}
    >
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          const error = run({
            type: 'assign',
            requestId: request,
            profileId,
            acceptanceDeadline: accept ? `${accept}:00+07:00` : '',
            contactDeadline: contact ? `${contact}:00+07:00` : '',
            note,
            replacesId: replaces?.id,
          });
          if (error) {
            setError(error);
            return;
          }
          onClose();
          notify({ message: 'Đã phân công trong bản mẫu. CTV cần nhận việc để mở liên hệ.' });
        }}
      >
        <Field label="Nhu cầu đủ điều kiện *">
          <select
            className="ws-input"
            value={request}
            disabled={Boolean(replaces)}
            onChange={(e) => {
              setRequest(e.target.value);
              setProfileId('');
            }}
          >
            <option value="">Chọn nhu cầu đã đồng ý liên hệ</option>
            {eligible.map((r) => (
              <option key={r.id} value={r.id}>
                {r.id} · {r.tenantName} · {r.areas.join(', ')}
              </option>
            ))}
          </select>
        </Field>
        {req && (
          <p className="rounded-lg bg-slate-50 p-3 text-sm">
            {budget(req)} · {req.roomType} · Cần thuê từ {formatDate(req.moveIn)}
          </p>
        )}
        <fieldset className="space-y-3">
          <legend className="mb-2 text-sm font-medium">CTV sẵn sàng và hỗ trợ khu vực này *</legend>
          {available.length ? (
            available.map((p) => (
              <label
                key={p.id}
                className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3"
              >
                <input
                  type="radio"
                  name="collaborator"
                  className="mt-1"
                  value={p.id}
                  checked={profileId === p.id}
                  onChange={() => setProfileId(p.id)}
                />
                <span className="min-w-0">
                  <strong className="text-sm font-medium">
                    {p.name} · {p.id}
                  </strong>
                  <span className="mt-1 block text-xs text-muted">
                    {p.areas.join(', ')} ·{' '}
                    {
                      assignments.filter((a) => a.collaboratorId === p.id && a.status === 'active')
                        .length
                    }{' '}
                    việc đang thực hiện
                  </span>
                </span>
              </label>
            ))
          ) : (
            <p className="text-sm text-muted">
              Chưa có CTV sẵn sàng hỗ trợ khu vực này. Có thể chờ CTV cập nhật lịch hoặc chọn nhu
              cầu khác.
            </p>
          )}
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Hạn nhận việc *" hint={`Sau ${formatDate(snapshot, true)} trong mẫu.`}>
            <input
              className="ws-input"
              type="datetime-local"
              value={accept}
              onChange={(e) => setAccept(e.target.value)}
            />
          </Field>
          <Field label="Hạn liên hệ khách *" hint="Phải sau hạn nhận việc.">
            <input
              className="ws-input"
              type="datetime-local"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
            />
          </Field>
        </div>
        <Field label={replaces ? 'Lý do chuyển giao *' : 'Ghi chú giao việc'}>
          <textarea
            className="ws-input"
            rows={3}
            maxLength={2000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
        <Alert>
          {replaces
            ? 'Chuyển giao thu hồi quyền liên hệ của CTV cũ; CTV mới cần nhận việc.'
            : 'Chỉ phân công nhu cầu đã đồng ý cho CTV liên hệ. Không chia sẻ số điện thoại trước khi nhận việc.'}
        </Alert>
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex justify-end gap-2">
          <button type="button" className="ws-button" onClick={onClose}>
            Hủy
          </button>
          <button className="ws-button ws-button-primary" disabled={!available.length}>
            Xác nhận phân công
          </button>
        </div>
      </form>
    </WorkspaceDialog>
  );
}
export function AdminAssignmentActions({ job }: { job: Assignment }) {
  const [decision, setDecision] = useState<{ title: string; action: CollaborationAction } | null>(
      null,
    ),
    [reassign, setReassign] = useState(false);
  return (
    <>
      {job.status === 'pending_verification' && job.report && (
        <>
          {[
            ['verified', 'Xác minh hoàn thành'],
            ['changes', 'Yêu cầu bổ sung'],
            ['rejected', 'Từ chối xác minh'],
          ].map(([value, label]) => (
            <button
              key={value}
              className={`ws-button w-full ${value === 'verified' ? 'ws-button-primary' : ''}`}
              onClick={() =>
                setDecision({
                  title: label,
                  action: {
                    type: 'verify',
                    id: job.id,
                    verification: value as 'verified' | 'changes' | 'rejected',
                    note: '',
                  },
                })
              }
            >
              {label}
            </button>
          ))}
        </>
      )}
      {activeAssignment(job) && (
        <>
          <button className="ws-button w-full" onClick={() => setReassign(true)}>
            Chuyển giao CTV khác
          </button>
          <button
            className="ws-button w-full !text-red-700"
            onClick={() =>
              setDecision({
                title: 'Thu hồi phân công',
                action: { type: 'revoke', id: job.id, note: '' },
              })
            }
          >
            Thu hồi phân công
          </button>
        </>
      )}
      {!activeAssignment(job) && (
        <p className="text-sm text-muted">Công việc đã kết thúc, chỉ đọc lịch sử.</p>
      )}
      {decision && <AdminDecisionDialog {...decision} onClose={() => setDecision(null)} />}{' '}
      {reassign && <AssignWorkDialog replaces={job} onClose={() => setReassign(false)} />}
    </>
  );
}
