'use client';
import Link from 'next/link';
import { Briefcase, CalendarDays, CheckCircle2, Clock3 } from '@/components/ui/icons';
import { Panel, StatCard } from '@/components/ui/WorkspaceUI';
import { useCollaboration } from './components/CollaborationProvider';
import { PageHeading, PreviewGate, Status } from './components/CollaborationUI';
import { AssignmentTable } from './CollaboratorJobsView';
import { ASSIGNMENT_STATES, CURRENT_COLLABORATOR_ID, formatDate } from './config';
export function CollaboratorOverviewView() {
  const { assignments, viewings, requests, snapshot } = useCollaboration();
  const mine = assignments.filter((a) => a.collaboratorId === CURRENT_COLLABORATOR_ID),
    pending = mine.filter((a) => a.status === 'pending_acceptance'),
    active = mine.filter((a) => a.status === 'active'),
    verification = mine.filter((a) => a.status === 'pending_verification');
  const upcoming = viewings
    .filter(
      (v) =>
        mine.some(
          (a) => a.id === v.assignmentId && ['active', 'pending_verification'].includes(a.status),
        ) && Date.parse(v.at) >= Date.parse(snapshot),
    )
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
    .slice(0, 3);
  return (
    <>
      <PageHeading
        title="Tổng quan công việc"
        description="Theo dõi công việc được giao và lịch dẫn khách của bạn."
      />
      <PreviewGate>
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <StatCard label="Chờ nhận việc" value={pending.length} icon={Briefcase} />
            <StatCard label="Đang thực hiện" value={active.length} icon={Clock3} />
            <StatCard label="Chờ Admin xác minh" value={verification.length} icon={CheckCircle2} />
            <StatCard
              label="Lịch xem hôm nay"
              value={
                viewings.filter(
                  (v) =>
                    mine.some((a) => a.id === v.assignmentId) &&
                    v.at.slice(0, 10) === snapshot.slice(0, 10),
                ).length
              }
              icon={CalendarDays}
            />
          </div>
          <Panel
            title="Công việc mới được giao"
            action={
              <Link href="/collaborator/jobs" className="ws-link text-sm">
                Công việc của tôi →
              </Link>
            }
          >
            <AssignmentTable rows={pending} />
          </Panel>
          <div className="grid items-start gap-5 xl:grid-cols-2">
            <Panel title="Việc cần làm">
              <div className="divide-y divide-border px-5">
                {[...active.filter((a) => !a.contact), ...verification].map((a) => (
                  <Link href={`/collaborator/jobs/${a.id}`} key={a.id} className="block py-4">
                    <p className="text-sm font-medium">
                      {a.status === 'pending_verification'
                        ? 'Theo dõi báo cáo đã gửi'
                        : 'Liên hệ khách'}{' '}
                      · {requests.find((r) => r.id === a.requestId)?.tenantName}
                    </p>
                    <p className="mt-1 text-xs text-muted">{a.id}</p>
                    <div className="mt-2">
                      <Status value={a.status} labels={ASSIGNMENT_STATES} />
                    </div>
                  </Link>
                ))}
                {!active.some((a) => !a.contact) && !verification.length && (
                  <p className="py-5 text-sm text-muted">
                    Bạn đã cập nhật các công việc cần xử lý.
                  </p>
                )}
              </div>
            </Panel>
            <Panel
              title="Lịch xem sắp tới"
              action={
                <Link href="/collaborator/schedule" className="ws-link text-sm">
                  Mở lịch dẫn khách →
                </Link>
              }
            >
              <div className="divide-y divide-border px-5">
                {upcoming.map((v) => (
                  <Link key={v.id} href="/collaborator/schedule" className="block py-4">
                    <p className="text-sm font-medium">
                      {formatDate(v.at, true)} · {v.area}
                    </p>
                    <p className="mt-2 text-xs text-muted">
                      {v.id} · {v.listingId}
                    </p>
                  </Link>
                ))}
                {!upcoming.length && (
                  <p className="py-5 text-sm text-muted">Chưa có lịch xem sắp tới.</p>
                )}
              </div>
            </Panel>
          </div>
          <p className="text-xs text-muted">
            Thời điểm mô phỏng: {formatDate(snapshot, true)}. Các hạn và lịch được tính theo mốc
            này.
          </p>
        </div>
      </PreviewGate>
    </>
  );
}
