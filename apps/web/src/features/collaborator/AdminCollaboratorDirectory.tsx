'use client';
import { useState } from 'react';
import {
  DataTable,
  DetailRows,
  Panel,
  Pagination,
  WorkspaceDialog,
  usePage,
} from '@/components/ui/WorkspaceUI';
import { useCollaboration } from './components/CollaborationProvider';
import { Filter, SearchInput, Status, Timeline } from './components/CollaborationUI';
import { AdminDecisionDialog } from './components/AdminWorkDialogs';
import { APPLICATION_STATES, DAYS, formatDate, normalize } from './config';
import type { CollaborationAction } from './preview-transitions';
export function AdminCollaboratorDirectory() {
  const { applications, profiles, assignments } = useCollaboration();
  const [query, setQuery] = useState(''),
    [appStatus, setAppStatus] = useState('all'),
    [approval, setApproval] = useState('all'),
    [readiness, setReadiness] = useState('all'),
    [selected, setSelected] = useState<{ kind: 'application' | 'profile'; id: string } | null>(
      null,
    ),
    [decision, setDecision] = useState<{ title: string; action: CollaborationAction } | null>(null);
  const apps = usePage(
    applications.filter(
      (a) =>
        (appStatus === 'all' || a.status === appStatus) &&
        normalize(`${a.id} ${a.name} ${a.phone}`).includes(normalize(query)),
    ),
    10,
  );
  const directory = usePage(
    profiles.filter(
      (p) =>
        (approval === 'all' || p.approval === approval) &&
        (readiness === 'all' ||
          (readiness === 'ready' && p.ready) ||
          (readiness === 'paused' && !p.ready)) &&
        normalize(`${p.id} ${p.name} ${p.phone} ${p.areas.join(' ')}`).includes(normalize(query)),
    ),
    10,
  );
  const record =
    selected?.kind === 'application'
      ? applications.find((a) => a.id === selected.id)
      : profiles.find((p) => p.id === selected?.id);
  return (
    <div className="space-y-5">
      <Panel
        title="Hồ sơ đăng ký"
        description="Hồ sơ do người đăng ký gửi lên, chờ Admin xét duyệt."
      >
        <div className="flex flex-wrap gap-2 p-4">
          <SearchInput
            value={query}
            onChange={(v) => {
              setQuery(v);
              apps.setPage(1);
              directory.setPage(1);
            }}
            placeholder="Tìm hồ sơ hoặc cộng tác viên..."
          />
          <Filter
            label="Trạng thái hồ sơ"
            value={appStatus}
            onChange={(v) => {
              setAppStatus(v);
              apps.setPage(1);
            }}
            options={APPLICATION_STATES}
            all="Mọi trạng thái"
          />
          <button
            className="ws-link"
            onClick={() => {
              setQuery('');
              setAppStatus('all');
              setApproval('all');
              setReadiness('all');
            }}
          >
            Xóa bộ lọc
          </button>
        </div>
        <DataTable
          rows={apps.rows}
          rowKey={(a) => a.id}
          columns={[
            { key: 'id', label: 'Hồ sơ', render: (a) => a.id },
            {
              key: 'name',
              label: 'Họ tên & liên hệ',
              render: (a) => (
                <>
                  {a.name}
                  <p className="text-xs text-muted">
                    {a.phone} · {a.email}
                  </p>
                </>
              ),
            },
            { key: 'area', label: 'Khu vực', render: (a) => a.areas.join(', ') },
            { key: 'date', label: 'Ngày đăng ký', render: (a) => formatDate(a.appliedAt) },
            {
              key: 'status',
              label: 'Trạng thái',
              render: (a) => <Status value={a.status} labels={APPLICATION_STATES} />,
            },
            {
              key: 'action',
              label: 'Thao tác',
              render: (a) => (
                <button
                  className="ws-link"
                  onClick={() => setSelected({ kind: 'application', id: a.id })}
                >
                  Xem hồ sơ
                </button>
              ),
            },
          ]}
        />
        <Pagination {...apps} onChange={apps.setPage} noun="hồ sơ" />
      </Panel>
      <Panel
        title="Danh sách CTV"
        description="Cộng tác viên đã được phê duyệt và các công việc đang thực hiện."
      >
        <div className="flex flex-wrap gap-2 p-4">
          <Filter
            label="Phê duyệt CTV"
            value={approval}
            onChange={(v) => {
              setApproval(v);
              directory.setPage(1);
            }}
            options={{ approved: 'Đã phê duyệt', suspended: 'Tạm ngừng quyền' }}
            all="Mọi phê duyệt"
          />
          <Filter
            label="Nhận việc CTV"
            value={readiness}
            onChange={(v) => {
              setReadiness(v);
              directory.setPage(1);
            }}
            options={{ ready: 'Sẵn sàng nhận việc', paused: 'Tạm không nhận việc' }}
            all="Mọi trạng thái nhận việc"
          />
        </div>
        <DataTable
          rows={directory.rows}
          rowKey={(p) => p.id}
          minWidth="min-w-[1000px]"
          columns={[
            { key: 'id', label: 'CTV', render: (p) => p.id },
            {
              key: 'name',
              label: 'Họ tên & liên hệ',
              render: (p) => (
                <>
                  {p.name}
                  <p className="text-xs text-muted">{p.phone}</p>
                </>
              ),
            },
            { key: 'areas', label: 'Khu vực hoạt động', render: (p) => p.areas.join(', ') },
            {
              key: 'approval',
              label: 'Phê duyệt',
              render: (p) => (
                <Status
                  value={p.approval}
                  labels={{ approved: 'Đã phê duyệt', suspended: 'Tạm ngừng quyền' }}
                />
              ),
            },
            {
              key: 'ready',
              label: 'Nhận việc',
              render: (p) => (
                <Status
                  value={p.ready ? 'ready' : 'paused'}
                  labels={{ ready: 'Sẵn sàng', paused: 'Tạm không nhận' }}
                />
              ),
            },
            {
              key: 'active',
              label: 'Đang làm',
              render: (p) =>
                assignments.filter((a) => a.collaboratorId === p.id && a.status === 'active')
                  .length,
            },
            {
              key: 'availability',
              label: 'Lịch sẵn sàng',
              render: (p) => (
                <span className="text-xs">
                  {p.availability.filter((d) => d.enabled).length} ngày/tuần
                </span>
              ),
            },
            {
              key: 'action',
              label: 'Thao tác',
              render: (p) => (
                <button
                  className="ws-link"
                  onClick={() => setSelected({ kind: 'profile', id: p.id })}
                >
                  Chi tiết
                </button>
              ),
            },
          ]}
        />
        <Pagination {...directory} onChange={directory.setPage} noun="cộng tác viên" />
      </Panel>
      {selected && record && (
        <WorkspaceDialog
          open
          wide
          title={`${selected.kind === 'application' ? 'Hồ sơ đăng ký' : 'Hồ sơ cộng tác viên'} · ${record.id}`}
          onClose={() => setSelected(null)}
        >
          <div className="space-y-5">
            <DetailRows
              rows={[
                ['Họ tên', record.name],
                ['Liên hệ', record.phone],
                ['Khu vực hoạt động', record.areas.join(', ')],
                ...('status' in record
                  ? ([
                      ['Trạng thái', APPLICATION_STATES[record.status]],
                      ['Ngày đăng ký', formatDate(record.appliedAt)],
                      ['Ghi chú xét duyệt', record.note ?? 'Chưa có'],
                    ] as [string, string][])
                  : ([
                      [
                        'Phê duyệt',
                        record.approval === 'approved' ? 'Đã phê duyệt' : 'Tạm ngừng quyền',
                      ],
                      ['Ngày kích hoạt', formatDate(record.activatedAt)],
                      ['Nhận việc', record.ready ? 'Sẵn sàng' : 'Tạm không nhận việc'],
                    ] as [string, string][])),
              ]}
            />
            <Panel title="Lịch sẵn sàng">
              <DetailRows
                rows={record.availability.map((d) => [
                  DAYS[d.day],
                  d.enabled
                    ? d.ranges.map((r) => `${r.from}–${r.to}`).join(', ')
                    : 'Không nhận việc',
                ])}
              />
            </Panel>
            <div className="flex flex-wrap gap-2">
              {'status' in record ? (
                ['pending', 'changes'].includes(record.status) &&
                (['approved', 'changes', 'rejected'] as const).map((status) => (
                  <button
                    key={status}
                    className={`ws-button ${status === 'approved' ? 'ws-button-primary' : ''}`}
                    onClick={() => {
                      setSelected(null);
                      setDecision({
                        title: APPLICATION_STATES[status],
                        action: { type: 'application', id: record.id, status, note: '' },
                      });
                    }}
                  >
                    {
                      {
                        approved: 'Phê duyệt hồ sơ',
                        changes: 'Yêu cầu bổ sung',
                        rejected: 'Từ chối hồ sơ',
                      }[status]
                    }
                  </button>
                ))
              ) : (
                <button
                  className="ws-button"
                  onClick={() => {
                    setSelected(null);
                    setDecision({
                      title:
                        record.approval === 'approved'
                          ? 'Tạm ngừng quyền cộng tác viên'
                          : 'Khôi phục quyền cộng tác viên',
                      action: {
                        type: 'access',
                        id: record.id,
                        approved: record.approval !== 'approved',
                        note: '',
                      },
                    });
                  }}
                >
                  {record.approval === 'approved' ? 'Tạm ngừng quyền' : 'Khôi phục quyền'}
                </button>
              )}
            </div>
            <Panel title="Lịch sử xử lý">
              <Timeline entityId={record.id} />
            </Panel>
          </div>
        </WorkspaceDialog>
      )}
      {decision && <AdminDecisionDialog {...decision} onClose={() => setDecision(null)} />}
    </div>
  );
}
