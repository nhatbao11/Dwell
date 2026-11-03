'use client';
import { useState } from 'react';
import { AppointmentStatus } from '@dwell/types';
import { Alert } from '@/components/ui/Alert';
import { WorkspaceDialog } from '@/components/ui/WorkspaceUI';
import { useToast } from '@/components/providers/ToastProvider';
import { useCollaboration } from './CollaborationProvider';
import { Field } from './CollaborationUI';
import {
  CONTACT_KINDS,
  CURRENT_COLLABORATOR_ID,
  RESULTS,
  contactAllowed,
  formatDate,
} from '../config';
import type { Assignment, ContactKind, GuidedViewing } from '../types';
export function JobActionDialog({
  job,
  kind,
  onClose,
}: {
  job: Assignment;
  kind: 'accept' | 'decline' | 'contact';
  onClose: () => void;
}) {
  const { run, snapshot } = useCollaboration();
  const { notify } = useToast();
  const [note, setNote] = useState(''),
    [contact, setContact] = useState<ContactKind>('contacted'),
    [callback, setCallback] = useState(''),
    [error, setError] = useState('');
  const titles = {
    accept: 'Nhận công việc',
    decline: 'Từ chối công việc',
    contact: 'Cập nhật liên hệ',
  };
  return (
    <WorkspaceDialog open title={`${titles[kind]} · ${job.id}`} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const error = run(
            kind === 'contact'
              ? {
                  type: 'contact',
                  id: job.id,
                  kind: contact,
                  note,
                  callbackAt: callback ? `${callback}:00+07:00` : null,
                }
              : { type: kind, id: job.id, note },
          );
          if (error) {
            setError(error);
            return;
          }
          onClose();
          notify({ message: 'Đã cập nhật công việc trong bản mẫu.' });
        }}
      >
        <Alert>Thao tác mô phỏng, không gọi điện hay gửi thông báo thật.</Alert>
        {kind === 'accept' ? (
          <p className="text-sm leading-6">
            Sau khi nhận việc, bạn được xem thông tin liên hệ mẫu cho phân công còn hiệu lực. Hạn
            liên hệ: {formatDate(job.contactDeadline, true)}.
          </p>
        ) : (
          <>
            <Field label={kind === 'decline' ? 'Lý do từ chối *' : 'Kết quả liên hệ'}>
              {kind === 'decline' ? (
                <textarea
                  className="ws-input"
                  rows={4}
                  maxLength={2000}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              ) : (
                <select
                  className="ws-input"
                  value={contact}
                  onChange={(e) => setContact(e.target.value as ContactKind)}
                >
                  {Object.entries(CONTACT_KINDS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            {kind === 'contact' && (
              <>
                <Field
                  label={
                    contact === 'no_need' ? 'Lý do khách không còn nhu cầu *' : 'Ghi chú liên hệ *'
                  }
                >
                  <textarea
                    className="ws-input"
                    rows={3}
                    maxLength={2000}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </Field>
                {contact === 'callback' && (
                  <Field
                    label="Hẹn liên hệ lại *"
                    hint={`Sau ${formatDate(snapshot, true)} trong dữ liệu mẫu.`}
                  >
                    <input
                      className="ws-input"
                      type="datetime-local"
                      value={callback}
                      onChange={(e) => setCallback(e.target.value)}
                    />
                  </Field>
                )}
              </>
            )}
          </>
        )}
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex justify-end gap-2">
          <button type="button" className="ws-button" onClick={onClose}>
            Hủy
          </button>
          <button className="ws-button ws-button-primary">
            {kind === 'contact'
              ? 'Lưu cập nhật'
              : kind === 'accept'
                ? 'Xác nhận nhận việc'
                : 'Xác nhận từ chối'}
          </button>
        </div>
      </form>
    </WorkspaceDialog>
  );
}
export function ProposalDialog({
  initialJobId,
  onClose,
}: {
  initialJobId?: string;
  onClose: () => void;
}) {
  const { assignments, profiles, requests, run, snapshot } = useCollaboration();
  const profile = profiles.find((p) => p.id === CURRENT_COLLABORATOR_ID);
  const available = assignments.filter((a) => contactAllowed(a, profile) && a.status === 'active');
  const [id, setId] = useState(initialJobId ?? available[0]?.id ?? ''),
    [listing, setListing] = useState(''),
    [at, setAt] = useState(''),
    [note, setNote] = useState(''),
    [error, setError] = useState('');
  const { notify } = useToast();
  return (
    <WorkspaceDialog open title="Đề xuất lịch dẫn khách" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const error = run({
            type: 'propose',
            id,
            listingId: listing.trim().toUpperCase(),
            at: at ? `${at}:00+07:00` : '',
            note,
          });
          if (error) {
            setError(error);
            return;
          }
          notify({ message: 'Đã tạo lịch đề xuất, chờ người thuê và chủ nhà xác nhận.' });
          onClose();
        }}
      >
        <Alert>Lịch đề xuất chưa được xác nhận. Người thuê và chủ nhà tự xác nhận lịch.</Alert>
        <Field label="Công việc *">
          <select className="ws-input" value={id} onChange={(e) => setId(e.target.value)}>
            <option value="">Chọn công việc đã nhận</option>
            {available.map((a) => (
              <option key={a.id} value={a.id}>
                {a.id} · {requests.find((r) => r.id === a.requestId)?.areas.join(', ')}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Listing ID *">
          <input
            className="ws-input"
            placeholder="LST-000902"
            value={listing}
            onChange={(e) => setListing(e.target.value)}
            maxLength={40}
          />
        </Field>
        <Field
          label="Thời gian xem *"
          hint={`Múi giờ Việt Nam. Sau ${formatDate(snapshot, true)} trong mẫu.`}
        >
          <input
            className="ws-input"
            type="datetime-local"
            value={at}
            onChange={(e) => setAt(e.target.value)}
          />
        </Field>
        <Field label="Ghi chú cuộc hẹn">
          <textarea
            className="ws-input"
            rows={3}
            maxLength={2000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
        {error && <Alert tone="error">{error}</Alert>}
        <button className="ws-button ws-button-primary" disabled={!available.length}>
          Gửi đề xuất lịch
        </button>
      </form>
    </WorkspaceDialog>
  );
}
export function canReportViewing(
  v: GuidedViewing,
  job: Assignment | undefined,
  allowed: boolean,
  snapshot: string,
) {
  return Boolean(
    job &&
    allowed &&
    ['active', 'pending_verification'].includes(job.status) &&
    v.status !== AppointmentStatus.CANCELLED &&
    v.tenantConfirmed &&
    v.landlordConfirmed &&
    Date.parse(v.at) <= Date.parse(snapshot) &&
    v.verification !== 'verified',
  );
}
export function ResultDialog({
  viewing,
  onClose,
}: {
  viewing: GuidedViewing;
  onClose: () => void;
}) {
  const { run } = useCollaboration();
  const { notify } = useToast();
  const [result, setResult] = useState(viewing.result ?? RESULTS[0]),
    [note, setNote] = useState(viewing.result ? viewing.note : ''),
    [error, setError] = useState('');
  return (
    <WorkspaceDialog open title={`Kết quả buổi xem · ${viewing.id}`} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const error = run({ type: 'result', id: viewing.id, result, note });
          if (error) {
            setError(error);
            return;
          }
          onClose();
          notify({ message: 'Đã gửi báo cáo mẫu, chờ Admin xác minh.' });
        }}
      >
        <p className="text-sm text-muted">
          {viewing.area} · {formatDate(viewing.at, true)}
        </p>
        <Field label="Kết quả buổi xem *">
          <select className="ws-input" value={result} onChange={(e) => setResult(e.target.value)}>
            {RESULTS.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </Field>
        <Field label="Nội dung báo cáo *">
          <textarea
            className="ws-input"
            rows={4}
            maxLength={2000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
        <Alert>
          Gửi báo cáo không xác minh việc thuê phòng và không tạo hợp đồng, tiền cọc hoặc hoa hồng.
        </Alert>
        {error && <Alert tone="error">{error}</Alert>}
        <button className="ws-button ws-button-primary">Gửi kết quả</button>
      </form>
    </WorkspaceDialog>
  );
}
