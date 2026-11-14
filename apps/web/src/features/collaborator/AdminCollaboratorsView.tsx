'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Briefcase, CalendarDays, CheckCircle2, Clock3, Users } from '@/components/ui/icons';
import { AppointmentStatus } from '@dwell/types';
import { DataTable, Panel, Pagination, StatCard, usePage } from '@/components/ui/WorkspaceUI';
import { useCollaboration } from './components/CollaborationProvider';
import { Filter, SearchInput, Status, Timeline } from './components/CollaborationUI';
import { AssignWorkDialog } from './components/AdminWorkDialogs';
import { ViewingDetail } from './components/ViewingDetail';
import { AdminCollaboratorDirectory } from './AdminCollaboratorDirectory';
import { CreateCollaboratorDialog } from '@/features/admin/components/CreateCollaboratorDialog';
import { useRouter } from 'next/navigation';
import { AssignmentTable } from './CollaboratorJobsView';
import {
  ASSIGNMENT_STATES,
  VIEWING_STATES,
  VERIFICATIONS,
  activeAssignment,
  budget,
  formatDate,
  inRange,
  normalize,
} from './config';
export type CollaboratorAdminSection =
  'overview' | 'directory' | 'assignments' | 'schedule' | 'results';
const sections = [
  ['overview', 'Tổng quan', '/admin/collaborators'],
  ['directory', 'Quản lý CTV', '/admin/collaborators/directory'],
  ['assignments', 'Phân công công việc', '/admin/collaborators/assignments'],
  ['schedule', 'Lịch dẫn khách', '/admin/collaborators/schedule'],
  ['results', 'Kết quả & hiệu suất', '/admin/collaborators/results'],
] as const;
export function AdminCollaboratorsView({
  section = 'overview',
}: {
  section?: CollaboratorAdminSection;
}) {
  const { assignments, profiles, requests, viewings, snapshot } = useCollaboration();
  const router = useRouter();
  const [creatingCollaborator, setCreatingCollaborator] = useState(false);
  const [assign, setAssign] = useState<string | boolean>(false);
  const eligible = requests.filter(
    (r) =>
      r.status === 'open' &&
      r.consent &&
      !assignments.some((a) => a.requestId === r.id && activeAssignment(a)),
  );
  const pending = assignments.filter((a) => a.status === 'pending_verification');
  return (
    <div className="collaboration-workspace space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <p className="text-muted">Quản trị / Cộng tác viên</p>
      </div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Quản lý Cộng tác viên</h1>
          <p className="mt-1 text-sm text-muted">
            Quản lý hồ sơ, phân công và theo dõi công việc dẫn khách của Cộng tác viên DWELL.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {section !== 'directory' && (
            <button
              type="button"
              className="ws-button ws-button-primary"
              onClick={() => setCreatingCollaborator(true)}
            >
              Tạo tài khoản CTV
            </button>
          )}
          <Link href="/collaborator" className="ws-button">
            Xem khu vực CTV →
          </Link>
        </div>
      </div>
      {creatingCollaborator && (
        <CreateCollaboratorDialog
          onClose={() => setCreatingCollaborator(false)}
          onCreated={() => router.push('/admin/collaborators/directory')}
        />
      )}
      <nav
        aria-label="Quản trị cộng tác viên"
        className="quick-areas flex gap-2 overflow-x-auto border-b border-border"
      >
        {sections.map(([key, label, href]) => (
          <Link
            key={key}
            href={href}
            aria-current={section === key ? 'page' : undefined}
            className={`shrink-0 border-b-2 px-3 py-3 text-sm ${section === key ? 'border-gold font-semibold' : 'border-transparent text-muted'}`}
          >
            {label}
            {key === 'assignments' && eligible.length > 0 ? (
              <span className="ml-2 text-xs">{eligible.length}</span>
            ) : key === 'results' && pending.length > 0 ? (
              <span className="ml-2 text-xs">{pending.length}</span>
            ) : null}
          </Link>
        ))}
      </nav>

      {section === 'directory' ? (
        <AdminCollaboratorDirectory />
      ) : section === 'assignments' ? (
        <AdminAssignments onAssign={setAssign} />
      ) : section === 'schedule' ? (
        <AdminGuidedSchedule />
      ) : section === 'results' ? (
        <AdminCollaborationResults />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Link href="/admin/collaborators/directory" className="ws-button">
              Tạo và quản lý tài khoản CTV →
            </Link>
            <StatCard label="Nhu cầu chờ phân công" value={eligible.length} icon={Briefcase} />
            <StatCard
              label="Đang thực hiện"
              value={assignments.filter((a) => a.status === 'active').length}
              icon={Clock3}
            />
            <StatCard label="Chờ xác minh kết quả" value={pending.length} icon={CheckCircle2} />
          </div>
          <div className="grid items-start gap-5 xl:grid-cols-2">
            <Panel title="Việc cần xử lý">
              <div className="space-y-3 p-5 text-sm">
                <Link href="/admin/collaborators/directory" className="ws-link">
                  Tạo và cấp tài khoản CTV →
                </Link>
                <br />
                <button className="ws-link" onClick={() => setAssign(true)}>
                  {eligible.length} nhu cầu đủ điều kiện chờ phân công →
                </button>
                <br />
                <Link href="/admin/collaborators/results" className="ws-link">
                  {pending.length} báo cáo cần xác minh →
                </Link>
              </div>
            </Panel>
            <Panel
              title="Lịch dẫn khách hôm nay"
              action={
                <Link href="/admin/collaborators/schedule" className="ws-link text-sm">
                  Mở lịch →
                </Link>
              }
            >
              <div className="divide-y divide-border px-5">
                {viewings
                  .filter((v) => v.at.slice(0, 10) === snapshot.slice(0, 10))
                  .map((v) => (
                    <Link
                      key={v.id}
                      href="/admin/collaborators/schedule"
                      className="block py-4 text-sm"
                    >
                      <p>
                        {formatDate(v.at, true)} · {v.area}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {v.id} ·{' '}
                        {
                          profiles.find(
                            (p) =>
                              p.id ===
                              assignments.find((a) => a.id === v.assignmentId)?.collaboratorId,
                          )?.name
                        }
                      </p>
                    </Link>
                  ))}
              </div>
            </Panel>
          </div>
          <Panel
            title="Phân công gần đây"
            action={
              <button className="ws-button" onClick={() => setAssign(true)}>
                Phân công CTV
              </button>
            }
          >
            <AssignmentTable
              rows={[...assignments]
                .sort((a, b) => Date.parse(b.assignedAt) - Date.parse(a.assignedAt))
                .slice(0, 5)}
              admin
            />
          </Panel>
          <Panel title="Hoạt động CTV gần đây">
            <Timeline entityId={assignments[0]?.id ?? ''} />
          </Panel>
        </div>
      )}

      {assign && (
        <AssignWorkDialog
          requestId={typeof assign === 'string' ? assign : undefined}
          onClose={() => setAssign(false)}
        />
      )}
    </div>
  );
}
function AdminAssignments({ onAssign }: { onAssign: (id: string | boolean) => void }) {
  const { requests, assignments } = useCollaboration();
  const [query, setQuery] = useState(''),
    [status, setStatus] = useState('all');
  const eligible = requests.filter(
    (r) =>
      r.status === 'open' &&
      r.consent &&
      !assignments.some((a) => a.requestId === r.id && activeAssignment(a)),
  );
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Nhu cầu đủ điều kiện chưa phân công"
          value={eligible.length}
          icon={Users}
        />
        <StatCard
          label="Công việc chờ CTV nhận"
          value={assignments.filter((a) => a.status === 'pending_acceptance').length}
          icon={Clock3}
        />
        <StatCard
          label="Công việc đang thực hiện"
          value={assignments.filter((a) => a.status === 'active').length}
          icon={Briefcase}
        />
      </div>
      <Panel
        title="Nhu cầu chờ phân công"
        description="Chỉ gồm yêu cầu hỗ trợ đã đồng ý cho CTV liên hệ."
        action={
          <button className="ws-button ws-button-primary" onClick={() => onAssign(true)}>
            Phân công CTV
          </button>
        }
      >
        <DataTable
          rows={eligible}
          rowKey={(r) => r.id}
          columns={[
            {
              key: 'id',
              label: 'Nhu cầu · Người thuê',
              render: (r) => (
                <>
                  {r.id}
                  <p className="text-xs text-muted">{r.tenantName}</p>
                </>
              ),
            },
            { key: 'area', label: 'Khu vực', render: (r) => r.areas.join(', ') },
            {
              key: 'budget',
              label: 'Ngân sách · Loại phòng',
              render: (r) => (
                <>
                  {budget(r)}
                  <p className="text-xs text-muted">{r.roomType}</p>
                </>
              ),
            },
            {
              key: 'action',
              label: 'Thao tác',
              render: (r) => (
                <button className="ws-link" onClick={() => onAssign(r.id)}>
                  Phân công
                </button>
              ),
            },
          ]}
        />
      </Panel>
      <Panel
        title="Danh sách phân công"
        footer="Thu hồi hoặc chuyển giao sẽ đóng quyền liên hệ của CTV cũ. Chỉ hoàn tất khi Admin xác minh kết quả."
      >
        <div className="flex flex-wrap gap-2 p-4">
          <SearchInput value={query} onChange={setQuery} />
          <Filter
            label="Trạng thái phân công"
            value={status}
            onChange={setStatus}
            options={ASSIGNMENT_STATES}
            all="Mọi trạng thái"
          />
          <button
            className="ws-link"
            onClick={() => {
              setQuery('');
              setStatus('all');
            }}
          >
            Xóa bộ lọc
          </button>
        </div>
        <AssignmentTable
          rows={assignments.filter(
            (a) =>
              (status === 'all' || a.status === status) &&
              normalize(
                `${a.id} ${a.collaboratorId} ${requests.find((r) => r.id === a.requestId)?.tenantName} ${requests.find((r) => r.id === a.requestId)?.areas.join(' ')}`,
              ).includes(normalize(query)),
          )}
          admin
        />
      </Panel>
    </div>
  );
}
function AdminGuidedSchedule() {
  const { viewings, assignments, profiles, requests, snapshot } = useCollaboration();
  const [query, setQuery] = useState(''),
    [period, setPeriod] = useState('today'),
    [collaborator, setCollaborator] = useState('all'),
    [status, setStatus] = useState('all'),
    [confirmation, setConfirmation] = useState('all'),
    [selected, setSelected] = useState<string | null>(null);
  const filtered = viewings
    .filter((v) => {
      const a = assignments.find((a) => a.id === v.assignmentId)!;
      const day = Date.parse(v.at),
        start = Date.parse(snapshot.slice(0, 10) + 'T00:00:00+07:00');
      return (
        (period === 'all' ||
          (period === 'today' && v.at.slice(0, 10) === snapshot.slice(0, 10)) ||
          (period !== 'today' && day >= start && day < start + Number(period) * 86400000)) &&
        (collaborator === 'all' || a.collaboratorId === collaborator) &&
        (status === 'all' || v.status === status) &&
        (confirmation === 'all' ||
          (confirmation === 'both' && v.tenantConfirmed && v.landlordConfirmed) ||
          (confirmation === 'landlord' && v.tenantConfirmed && !v.landlordConfirmed) ||
          (confirmation === 'none' && !v.tenantConfirmed && !v.landlordConfirmed)) &&
        normalize(`${v.id} ${v.assignmentId} ${v.listingId} ${v.area}`).includes(normalize(query))
      );
    })
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const page = usePage(filtered, 10);
  return (
    <Panel
      title="Lịch dẫn khách"
      description={`${viewings.length} lịch hẹn · ${viewings.filter((v) => v.at.slice(0, 10) === snapshot.slice(0, 10)).length} hôm nay`}
      footer="Chỉ người thuê và chủ nhà xác nhận lịch. Admin không xác nhận thay, không sửa giờ hẹn tại đây."
    >
      <div className="flex flex-wrap gap-2 p-4">
        <SearchInput
          value={query}
          onChange={(v) => {
            setQuery(v);
            page.setPage(1);
          }}
          placeholder="Tìm lịch hẹn, tin đăng, khu vực..."
        />
        <select
          aria-label="Khoảng lịch quản trị"
          className="ws-input sm:!w-auto"
          value={period}
          onChange={(e) => {
            setPeriod(e.target.value);
            page.setPage(1);
          }}
        >
          {[
            ['today', 'Hôm nay'],
            ['7', '7 ngày'],
            ['30', '30 ngày'],
            ['all', 'Tất cả'],
          ].map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <Filter
          label="Cộng tác viên lịch hẹn"
          value={collaborator}
          onChange={(v) => {
            setCollaborator(v);
            page.setPage(1);
          }}
          options={Object.fromEntries(profiles.map((p) => [p.id, p.name]))}
          all="Mọi cộng tác viên"
        />
        <Filter
          label="Trạng thái lịch quản trị"
          value={status}
          onChange={(v) => {
            setStatus(v);
            page.setPage(1);
          }}
          options={VIEWING_STATES}
          all="Mọi trạng thái lịch"
        />
        <Filter
          label="Mức xác nhận"
          value={confirmation}
          onChange={(v) => {
            setConfirmation(v);
            page.setPage(1);
          }}
          options={{
            both: 'Đủ hai bên xác nhận',
            landlord: 'Chờ chủ nhà xác nhận',
            none: 'Chưa bên nào xác nhận',
          }}
          all="Mọi mức xác nhận"
        />
        <button
          className="ws-link"
          onClick={() => {
            setQuery('');
            setPeriod('today');
            setCollaborator('all');
            setStatus('all');
            setConfirmation('all');
            page.setPage(1);
          }}
        >
          Xóa bộ lọc
        </button>
      </div>
      <DataTable
        rows={page.rows}
        rowKey={(v) => v.id}
        minWidth="min-w-[1100px]"
        columns={[
          { key: 'time', label: 'Thời gian', render: (v) => formatDate(v.at, true) },
          {
            key: 'id',
            label: 'Lịch hẹn',
            render: (v) => (
              <>
                {v.id}
                <p className="text-xs text-muted">{v.assignmentId}</p>
              </>
            ),
          },
          {
            key: 'people',
            label: 'CTV · Người thuê',
            render: (v) => {
              const a = assignments.find((a) => a.id === v.assignmentId)!;
              return (
                <>
                  {profiles.find((p) => p.id === a.collaboratorId)?.name}
                  <p className="text-xs text-muted">
                    {requests.find((r) => r.id === a.requestId)?.tenantName}
                  </p>
                </>
              );
            },
          },
          {
            key: 'area',
            label: 'Khu vực · Tin đăng',
            render: (v) => (
              <>
                {v.area}
                <p className="text-xs text-muted">{v.listingId}</p>
              </>
            ),
          },
          {
            key: 'confirmation',
            label: 'Xác nhận',
            render: (v) => (
              <span className="text-xs">
                Người thuê: {v.tenantConfirmed ? 'Đã xác nhận' : 'Chưa xác nhận'}
                <br />
                Chủ nhà: {v.landlordConfirmed ? 'Đã xác nhận' : 'Chưa xác nhận'}
              </span>
            ),
          },
          {
            key: 'state',
            label: 'Trạng thái · Kết quả',
            render: (v) => (
              <>
                <Status value={v.status} labels={VIEWING_STATES} />
                <p className="mt-1 text-xs text-muted">{v.result ?? 'Chưa có kết quả'}</p>
              </>
            ),
          },
          {
            key: 'action',
            label: 'Xem',
            render: (v) => (
              <button className="ws-link" onClick={() => setSelected(v.id)}>
                Chi tiết
              </button>
            ),
          },
        ]}
      />
      <Pagination {...page} onChange={page.setPage} noun="lịch hẹn" />
      {selected && <ViewingDetail id={selected} onClose={() => setSelected(null)} />}
    </Panel>
  );
}
function AdminCollaborationResults() {
  const { assignments, viewings, profiles, requests, snapshot } = useCollaboration();
  const [period, setPeriod] = useState('30');
  const filtered = assignments.filter((a) => inRange(a.assignedAt, snapshot, Number(period)));
  const pending = assignments.filter((a) => a.status === 'pending_verification' && a.report);
  const completed = filtered.filter((a) => a.status === 'completed');
  const performance = profiles.map((p) => {
    const jobs = filtered.filter((a) => a.collaboratorId === p.id);
    const done = jobs.filter((a) => a.status === 'completed');
    const jobIds = new Set(jobs.map((a) => a.id));
    return {
      id: p.id,
      name: p.name,
      total: jobs.length,
      accepted: jobs.filter((a) => a.acceptedAt).length,
      completed: done.length,
      viewings: viewings.filter(
        (v) => jobIds.has(v.assignmentId) && v.status === AppointmentStatus.COMPLETED,
      ).length,
      rented: done.filter((a) => a.report?.result === 'Khách đã thuê phòng').length,
    };
  });
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Xác minh báo cáo không tạo hợp đồng thuê hoặc giao dịch tài chính.
        </p>
        <label className="text-xs text-muted">
          Thời gian thống kê{' '}
          <select
            className="ws-input !w-auto"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          >
            {[30, 90, 0].map((d) => (
              <option key={d} value={d}>
                {d ? `${d} ngày` : 'Tất cả'}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Công việc được giao" value={filtered.length} icon={Briefcase} />
        <StatCard label="Đã xác minh hoàn tất" value={completed.length} icon={CheckCircle2} />
        <StatCard
          label="Buổi xem đã hoàn tất"
          value={
            viewings.filter(
              (v) =>
                filtered.some((a) => a.id === v.assignmentId) &&
                v.status === AppointmentStatus.COMPLETED,
            ).length
          }
          icon={CalendarDays}
        />
        <StatCard
          label="Khách thuê đã xác minh"
          value={completed.filter((a) => a.report?.result === 'Khách đã thuê phòng').length}
          icon={Users}
        />
      </div>
      <Panel
        title="Báo cáo chờ xác minh"
        description="Hàng đợi hiện tại không giới hạn bởi kỳ thống kê."
      >
        <DataTable
          rows={pending}
          rowKey={(a) => a.id}
          columns={[
            {
              key: 'id',
              label: 'Công việc',
              render: (a) => (
                <>
                  {a.id}
                  <p className="text-xs text-muted">
                    {requests.find((r) => r.id === a.requestId)?.areas.join(', ')}
                  </p>
                </>
              ),
            },
            {
              key: 'profile',
              label: 'Cộng tác viên',
              render: (a) => profiles.find((p) => p.id === a.collaboratorId)?.name,
            },
            { key: 'result', label: 'Kết quả báo cáo', render: (a) => a.report?.result },
            {
              key: 'verification',
              label: 'Xác minh',
              render: (a) => <Status value={a.report!.verification} labels={VERIFICATIONS} />,
            },
            { key: 'date', label: 'Gửi lúc', render: (a) => formatDate(a.report!.at, true) },
            {
              key: 'action',
              label: 'Thao tác',
              render: (a) => (
                <Link
                  className="ws-link whitespace-nowrap"
                  href={`/admin/collaborators/assignments/${a.id}`}
                >
                  Xem báo cáo
                </Link>
              ),
            },
          ]}
        />
      </Panel>
      <Panel
        title="Hiệu suất theo cộng tác viên"
        description="Công việc được nhóm theo ngày phân công; số thuê chỉ tính báo cáo đã được Admin xác minh."
      >
        <DataTable
          rows={performance}
          rowKey={(p) => p.id}
          columns={[
            {
              key: 'name',
              label: 'Cộng tác viên',
              render: (p) => (
                <>
                  {p.name}
                  <p className="text-xs text-muted">{p.id}</p>
                </>
              ),
            },
            { key: 'total', label: 'Được giao', render: (p) => p.total },
            { key: 'accepted', label: 'Đã nhận', render: (p) => p.accepted },
            { key: 'done', label: 'Hoàn tất', render: (p) => p.completed },
            { key: 'viewings', label: 'Buổi xem', render: (p) => p.viewings },
            { key: 'rented', label: 'Khách đã thuê', render: (p) => p.rented },
            {
              key: 'rate',
              label: 'Tỷ lệ hoàn tất / đã nhận',
              render: (p) =>
                p.accepted ? `${((p.completed / p.accepted) * 100).toFixed(1)}%` : 'Chưa có',
            },
          ]}
        />
      </Panel>
    </div>
  );
}
