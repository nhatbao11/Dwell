'use client';
import Link from 'next/link';
import { useState } from 'react';
import { DataTable, Panel, Pagination, usePage } from '@/components/ui/WorkspaceUI';
import { useCollaboration } from './components/CollaborationProvider';
import {
  Filter,
  PageHeading,
  PreviewGate,
  SearchInput,
  Status,
} from './components/CollaborationUI';
import {
  ASSIGNMENT_STATES,
  CURRENT_COLLABORATOR_ID,
  VERIFICATIONS,
  RESULTS,
  activeAssignment,
  budget,
  formatDate,
  inRange,
  normalize,
} from './config';
import type { Assignment } from './types';
export function AssignmentTable({
  rows,
  history = false,
  admin = false,
}: {
  rows: Assignment[];
  history?: boolean;
  admin?: boolean;
}) {
  const { requests, profiles, viewings } = useCollaboration();
  const page = usePage(rows, 10);
  return (
    <>
      <DataTable
        rows={page.rows}
        rowKey={(a) => a.id}
        minWidth="min-w-[940px]"
        columns={[
          {
            key: 'id',
            label: 'Công việc',
            render: (a) => (
              <>
                <p className="whitespace-nowrap font-medium">{a.id}</p>
                <p className="mt-1 text-xs text-muted">
                  {a.acceptedAt ? 'Nhận việc' : 'Phân công'}{' '}
                  {formatDate(a.acceptedAt ?? a.assignedAt, true)}
                </p>
              </>
            ),
          },
          {
            key: 'area',
            label: 'Khu vực',
            render: (a) => requests.find((r) => r.id === a.requestId)?.areas.join(', '),
          },
          ...(history
            ? [
                {
                  key: 'visits',
                  label: 'Lịch xem',
                  render: (a: Assignment) => viewings.filter((v) => v.assignmentId === a.id).length,
                },
                {
                  key: 'result',
                  label: 'Kết quả báo cáo',
                  render: (a: Assignment) =>
                    a.report?.result ?? <span className="text-muted">Không áp dụng</span>,
                },
                {
                  key: 'verification',
                  label: 'Xác minh',
                  render: (a: Assignment) =>
                    a.report ? (
                      <Status value={a.report.verification} labels={VERIFICATIONS} />
                    ) : (
                      <span className="text-xs text-muted">Không áp dụng</span>
                    ),
                },
              ]
            : [
                {
                  key: 'budget',
                  label: 'Ngân sách · Loại phòng',
                  render: (a: Assignment) => {
                    const r = requests.find((r) => r.id === a.requestId)!;
                    return (
                      <>
                        {budget(r)}
                        <p className="mt-1 text-xs text-muted">{r.roomType}</p>
                      </>
                    );
                  },
                },
                ...(admin
                  ? [
                      {
                        key: 'profile',
                        label: 'CTV phụ trách',
                        render: (a: Assignment) => (
                          <>
                            {profiles.find((p) => p.id === a.collaboratorId)?.name}
                            <p className="text-xs text-muted">{a.collaboratorId}</p>
                          </>
                        ),
                      },
                    ]
                  : []),
              ]),
          {
            key: 'deadline',
            label: history ? 'Ngày kết thúc' : 'Hạn xử lý',
            render: (a) =>
              formatDate(
                history
                  ? a.endedAt
                  : a.status === 'pending_acceptance'
                    ? a.acceptanceDeadline
                    : a.contactDeadline,
                !history,
              ),
          },
          ...(!history
            ? [
                {
                  key: 'state',
                  label: 'Trạng thái',
                  render: (a: Assignment) => <Status value={a.status} labels={ASSIGNMENT_STATES} />,
                },
              ]
            : []),
          {
            key: 'action',
            label: 'Thao tác',
            render: (a) => (
              <Link
                className="ws-link whitespace-nowrap"
                href={
                  admin ? `/admin/collaborators/assignments/${a.id}` : `/collaborator/jobs/${a.id}`
                }
              >
                Xem chi tiết
              </Link>
            ),
          },
        ]}
      />
      <Pagination {...page} onChange={page.setPage} noun="công việc" />
    </>
  );
}
export function CollaboratorJobsView({ history = false }: { history?: boolean }) {
  const { assignments, requests, viewings, snapshot } = useCollaboration();
  const [query, setQuery] = useState(''),
    [filter, setFilter] = useState('all'),
    [period, setPeriod] = useState('all'),
    [result, setResult] = useState('all'),
    [sort, setSort] = useState('deadline');
  const mine = assignments.filter((a) => a.collaboratorId === CURRENT_COLLABORATOR_ID);
  const scoped = mine.filter((a) => (history ? !activeAssignment(a) : activeAssignment(a)));
  const filtered = scoped
    .filter((a) => {
      const r = requests.find((r) => r.id === a.requestId)!;
      return (
        (filter === 'all' ||
          a.status === filter ||
          (filter === 'attention' && a.status === 'active' && !a.contact)) &&
        (period === 'all' || inRange(a.endedAt ?? a.assignedAt, snapshot, Number(period))) &&
        (result === 'all' ||
          (result === 'verified' && a.report?.verification === 'verified') ||
          (result === 'none' && !a.report) ||
          a.report?.result === result) &&
        normalize(
          `${a.id} ${r.areas.join(' ')} ${r.listingId ?? ''} ${viewings
            .filter((v) => v.assignmentId === a.id)
            .map((v) => v.listingId)
            .join(' ')}`,
        ).includes(normalize(query))
      );
    })
    .sort((a, b) =>
      history
        ? Date.parse(b.endedAt ?? b.assignedAt) - Date.parse(a.endedAt ?? a.assignedAt)
        : sort === 'new'
          ? Date.parse(b.assignedAt) - Date.parse(a.assignedAt)
          : Date.parse(
              a.status === 'pending_acceptance' ? a.acceptanceDeadline : a.contactDeadline,
            ) -
            Date.parse(
              b.status === 'pending_acceptance' ? b.acceptanceDeadline : b.contactDeadline,
            ),
    );
  const reset = () => {
    setQuery('');
    setFilter('all');
    setPeriod('all');
    setResult('all');
  };
  return (
    <>
      <PageHeading
        title={history ? 'Lịch sử công việc' : 'Công việc của tôi'}
        description={
          history
            ? 'Các công việc đã kết thúc, kết quả đã gửi và trạng thái xác minh của Admin.'
            : 'Theo dõi, nhận và cập nhật tiến độ các công việc được Admin phân công.'
        }
      />
      <PreviewGate>
        <div className="space-y-4">
          {!history && (
            <div className="flex flex-wrap items-center gap-2">
              {[
                ['all', 'Tất cả'],
                ['pending_acceptance', 'Chờ nhận'],
                ['active', 'Đang thực hiện'],
                ['pending_verification', 'Chờ xác minh'],
                ['attention', 'Cần chú ý'],
              ].map(([value, label]) => (
                <button
                  key={value}
                  className={`ws-button ${filter === value ? 'ws-button-primary' : ''}`}
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                >
                  {label}{' '}
                  <span>
                    {value === 'all'
                      ? scoped.length
                      : value === 'attention'
                        ? scoped.filter((a) => a.status === 'active' && !a.contact).length
                        : scoped.filter((a) => a.status === value).length}
                  </span>
                </button>
              ))}
            </div>
          )}
          <Panel>
            <div className="flex flex-wrap gap-2 p-3">
              <SearchInput value={query} onChange={setQuery} />
              {history ? (
                <>
                  <Filter
                    label="Thời gian lịch sử"
                    value={period}
                    onChange={setPeriod}
                    all="Tất cả thời gian"
                    options={{ 30: '30 ngày gần đây', 90: '90 ngày gần đây' }}
                  />
                  <Filter
                    label="Trạng thái lịch sử"
                    value={filter}
                    onChange={setFilter}
                    all="Tất cả trạng thái"
                    options={{ completed: 'Hoàn tất', declined: 'Đã từ chối', cancelled: 'Đã hủy' }}
                  />
                  <Filter
                    label="Kết quả lịch sử"
                    value={result}
                    onChange={setResult}
                    all="Tất cả kết quả"
                    options={{
                      ...Object.fromEntries(RESULTS.map((result) => [result, result])),
                      verified: 'Đã xác minh',
                      none: 'Không áp dụng',
                    }}
                  />
                </>
              ) : (
                <select
                  aria-label="Sắp xếp công việc"
                  className="ws-input sm:!w-auto"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option value="deadline">Hạn phản hồi gần nhất</option>
                  <option value="new">Mới giao gần đây</option>
                </select>
              )}
              <button className="ws-link text-xs" onClick={reset}>
                Xóa bộ lọc
              </button>
            </div>
            {history && (
              <div className="mx-3 flex flex-wrap gap-5 border-t border-border py-3 text-xs text-muted">
                <span>
                  Tổng số <strong className="text-navy">{scoped.length}</strong> công việc
                </span>
                <span>
                  Hoàn tất{' '}
                  <strong className="text-emerald-700">
                    {scoped.filter((a) => a.status === 'completed').length}
                  </strong>
                </span>
                <span>
                  Không hoàn tất{' '}
                  <strong className="text-navy">
                    {scoped.filter((a) => a.status !== 'completed').length}
                  </strong>
                </span>
                <span className="sm:ml-auto">
                  Hiển thị {filtered.length} trong {scoped.length} công việc
                </span>
              </div>
            )}
          </Panel>
          <Panel title={history ? undefined : 'Danh sách công việc'}>
            <AssignmentTable rows={filtered} history={history} />
          </Panel>
        </div>
      </PreviewGate>
    </>
  );
}
