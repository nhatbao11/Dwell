'use client';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { Alert } from '@/components/ui/Alert';
import { EmptyState } from '@/components/ui/EmptyState';
import { Badge, DetailRows, Panel } from '@/components/ui/WorkspaceUI';
import { useCollaboration } from './CollaborationProvider';
import { Status, Timeline } from './CollaborationUI';
import { JobActionDialog, ProposalDialog } from './WorkDialogs';
import {
  ASSIGNMENT_STATES,
  CONTACT_KINDS,
  CURRENT_COLLABORATOR_ID,
  VERIFICATIONS,
  budget,
  contactAllowed,
  formatDate,
} from '../config';
export function AssignmentDetail({
  id,
  admin = false,
  actions,
}: {
  id: string;
  admin?: boolean;
  actions?: ReactNode;
}) {
  const { assignments, requests, profiles, viewings, snapshot } = useCollaboration();
  const job = assignments.find((a) => a.id === id);
  const profile = profiles.find((p) => p.id === CURRENT_COLLABORATOR_ID);
  const [action, setAction] = useState<'accept' | 'decline' | 'contact' | null>(null),
    [propose, setPropose] = useState(false);
  if (!job || (!admin && job.collaboratorId !== CURRENT_COLLABORATOR_ID))
    return (
      <EmptyState
        title="Không tìm thấy công việc"
        description="Công việc không thuộc cộng tác viên hiện tại hoặc không có trong dữ liệu mẫu."
      />
    );
  const request = requests.find((r) => r.id === job.requestId)!;
  const owner = profiles.find((p) => p.id === job.collaboratorId)!;
  const allowed = contactAllowed(job, profile) && request.consent;
  const list = viewings.filter((v) => v.assignmentId === job.id);
  const canAccept =
    job.status === 'pending_acceptance' &&
    !job.revoked &&
    profile?.approval === 'approved' &&
    Date.parse(job.acceptanceDeadline) > Date.parse(snapshot);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-3 text-sm">
        <span className="text-muted">
          {admin ? 'Quản trị / Cộng tác viên' : 'Công việc của tôi'} / {job.id}
        </span>
        <Link
          className="ws-link"
          href={admin ? '/admin/collaborators/assignments' : '/collaborator/jobs'}
        >
          ← Quay lại danh sách
        </Link>
      </div>
      <Panel>
        <div className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs text-muted">{job.id}</p>
              <h1 className="mt-1 text-xl font-semibold">
                {request.areas.join(', ')} · {request.roomType}
              </h1>
              <p className="mt-2 text-sm text-muted">
                Người thuê {request.tenantName} · Phân công {formatDate(job.assignedAt, true)}
              </p>
            </div>
            <Status value={job.status} labels={ASSIGNMENT_STATES} />
          </div>
          <p className="mt-4 border-t border-border pt-3 text-sm">
            {budget(request)} · Hạn {job.status === 'pending_acceptance' ? 'nhận việc' : 'liên hệ'}:{' '}
            {formatDate(
              job.status === 'pending_acceptance' ? job.acceptanceDeadline : job.contactDeadline,
              true,
            )}
          </p>
        </div>
      </Panel>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <Panel title="Yêu cầu thuê">
            <DetailRows
              rows={[
                ['RentalRequest ID', request.id],
                ['Người thuê', `${request.tenantName} · ${request.tenantId}`],
                ['Khu vực mong muốn', request.areas.join(', ')],
                ['Ngân sách', budget(request)],
                ['Loại phòng', request.roomType],
                ['Thời gian cần thuê', formatDate(request.moveIn)],
                ['Tin đăng', request.listingId ?? 'Chưa chọn tin đăng'],
              ]}
            />
          </Panel>
          <Panel title="Liên hệ khách">
            <div className="p-5">
              {admin || allowed ? (
                <>
                  <p className="text-sm font-medium">{request.tenantName}</p>
                  <p className="mt-2 text-lg font-semibold">{request.phone}</p>
                  <p className="mt-2 text-xs text-muted">
                    Số điện thoại mẫu dạng rút gọn. Thời gian phù hợp: 18:00–21:00 các ngày trong
                    tuần.
                  </p>
                </>
              ) : (
                <Alert>
                  {job.revoked
                    ? 'Quyền liên hệ đã được thu hồi.'
                    : job.status === 'pending_acceptance'
                      ? 'Số điện thoại chỉ được chia sẻ sau khi bạn nhận việc.'
                      : 'Thông tin liên hệ đã đóng khi công việc kết thúc hoặc quyền CTV bị ngừng.'}
                </Alert>
              )}
              {job.contact && (
                <div className="mt-4 border-t border-border pt-3">
                  <Badge>{CONTACT_KINDS[job.contact.kind]}</Badge>
                  <p className="mt-2 text-sm leading-6">{job.contact.note}</p>
                  <p className="mt-1 text-xs text-muted">
                    {formatDate(job.contact.at, true)}
                    {job.contact.callbackAt
                      ? ` · Hẹn lại ${formatDate(job.contact.callbackAt, true)}`
                      : ''}
                  </p>
                </div>
              )}
            </div>
          </Panel>
          <Panel title="Lịch dẫn khách">
            <div className="divide-y divide-border px-5">
              {list.length ? (
                list.map((v) => (
                  <div key={v.id} className="py-4">
                    <p className="text-sm font-medium">
                      {v.id} · {formatDate(v.at, true)}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {v.listingId} · {v.area}
                    </p>
                    {v.result && <p className="mt-2 text-sm">{v.result}</p>}
                  </div>
                ))
              ) : (
                <p className="py-5 text-sm text-muted">Chưa có lịch xem phòng.</p>
              )}
              <Link
                href={admin ? '/admin/collaborators/schedule' : '/collaborator/schedule'}
                className="ws-link py-3 text-sm"
              >
                Mở lịch dẫn khách →
              </Link>
            </div>
          </Panel>
          <Panel title="Kết quả và xác minh">
            {job.report ? (
              <>
                <DetailRows
                  rows={[
                    ['Kết quả đã gửi', job.report.result],
                    ['Gửi lúc', formatDate(job.report.at, true)],
                    [
                      'Xác minh',
                      <Status
                        key="verification"
                        value={job.report.verification}
                        labels={VERIFICATIONS}
                      />,
                    ],
                  ]}
                />
                <div className="space-y-2 p-5 text-sm leading-6">
                  <p>{job.report.note}</p>
                  {job.report.adminNote && (
                    <p className="rounded-lg bg-slate-50 p-3">
                      Nhận xét Admin: {job.report.adminNote}
                    </p>
                  )}
                </div>
              </>
            ) : (
              <p className="p-5 text-sm text-muted">
                Chưa gửi kết quả. Ghi nhận tại từng buổi xem trong mục Lịch dẫn khách.
              </p>
            )}
          </Panel>
          <Panel title="Tiến độ và lịch sử xử lý">
            <Timeline entityId={job.id} />
          </Panel>
        </div>
        <aside className="space-y-4 xl:sticky xl:top-4">
          <Panel title={admin ? 'Thao tác quản trị' : 'Xử lý công việc'}>
            <div className="space-y-3 p-5">
              {admin ? (
                actions
              ) : job.status === 'pending_acceptance' ? (
                <>
                  <button
                    className="ws-button ws-button-primary w-full"
                    disabled={!canAccept}
                    onClick={() => setAction('accept')}
                  >
                    Nhận công việc
                  </button>
                  <button
                    className="ws-button w-full !text-red-700"
                    disabled={!canAccept}
                    onClick={() => setAction('decline')}
                  >
                    Từ chối
                  </button>
                  {!canAccept && (
                    <p className="text-xs text-muted">
                      Đã hết hạn nhận việc hoặc quyền cộng tác viên bị ngừng. Liên hệ Admin để phân
                      công lại.
                    </p>
                  )}
                </>
              ) : allowed && job.status === 'active' ? (
                <>
                  <button
                    className="ws-button ws-button-primary w-full"
                    onClick={() => setAction('contact')}
                  >
                    Cập nhật liên hệ
                  </button>
                  <button className="ws-button w-full" onClick={() => setPropose(true)}>
                    Đề xuất lịch xem
                  </button>
                </>
              ) : (
                <p className="text-sm leading-6 text-muted">
                  {job.status === 'pending_verification'
                    ? 'Báo cáo đã gửi, chờ Admin xác minh. Bạn có thể sửa báo cáo chưa xác minh tại lịch dẫn khách.'
                    : 'Công việc chỉ đọc ở trạng thái hiện tại.'}
                </p>
              )}
            </div>
          </Panel>
          <Panel title="Thông tin phân công">
            <DetailRows
              rows={[
                ['Cộng tác viên', owner.name],
                ['Collaborator ID', owner.id],
                ['Nhận việc lúc', formatDate(job.acceptedAt, true)],
                ['Kết thúc', formatDate(job.endedAt, true)],
              ]}
            />
            {job.adminNote && (
              <p className="p-5 text-sm leading-6 text-muted">Ghi chú Admin: {job.adminNote}</p>
            )}
          </Panel>
        </aside>
      </div>
      {action && (
        <JobActionDialog key={action} job={job} kind={action} onClose={() => setAction(null)} />
      )}{' '}
      {propose && <ProposalDialog initialJobId={job.id} onClose={() => setPropose(false)} />}
    </div>
  );
}
