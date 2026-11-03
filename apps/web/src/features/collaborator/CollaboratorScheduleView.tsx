'use client';
import { useState } from 'react';
import { CalendarPlus } from '@/components/ui/icons';
import { Panel, DataTable, Pagination, usePage } from '@/components/ui/WorkspaceUI';
import { useCollaboration } from './components/CollaborationProvider';
import {
  ConfirmationLine,
  Filter,
  PageHeading,
  PreviewGate,
  SearchInput,
  Status,
} from './components/CollaborationUI';
import { ProposalDialog, ResultDialog, canReportViewing } from './components/WorkDialogs';
import { ViewingDetail } from './components/ViewingDetail';
import {
  CURRENT_COLLABORATOR_ID,
  VERIFICATIONS,
  VIEWING_STATES,
  contactAllowed,
  formatDate,
  normalize,
} from './config';
import type { GuidedViewing } from './types';
export function ViewingCards({
  rows,
  onDetail,
  onReport,
}: {
  rows: GuidedViewing[];
  onDetail: (id: string) => void;
  onReport: (v: GuidedViewing) => void;
}) {
  const { assignments, requests, profiles, snapshot } = useCollaboration();
  const profile = profiles.find((p) => p.id === CURRENT_COLLABORATOR_ID);
  return (
    <div className="divide-y divide-border">
      {rows.length ? (
        rows.map((v) => {
          const a = assignments.find((a) => a.id === v.assignmentId)!;
          const r = requests.find((r) => r.id === a.requestId)!;
          const reportable = canReportViewing(v, a, contactAllowed(a, profile), snapshot);
          return (
            <article
              key={v.id}
              className="grid gap-4 p-4 sm:grid-cols-[88px_minmax(0,1fr)] xl:grid-cols-[88px_minmax(0,1fr)_226px]"
            >
              <div>
                <strong className="text-xl">
                  {new Intl.DateTimeFormat('vi-VN', {
                    timeZone: 'Asia/Ho_Chi_Minh',
                    hour: '2-digit',
                    minute: '2-digit',
                    hourCycle: 'h23',
                  }).format(new Date(v.at))}
                </strong>
                <p className="mt-1 text-xs text-muted">{formatDate(v.at)}</p>
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Status value={v.status} labels={VIEWING_STATES} />
                  <span className="text-xs text-muted">{v.id}</span>
                </div>
                <p className="mt-2 text-sm font-semibold">{v.area}</p>
                <p className="mt-2 text-xs text-muted">
                  {v.listingId} · {a.id} · {r.tenantName}
                </p>
                <div className="mt-2 flex flex-wrap gap-3">
                  <ConfirmationLine label="Người thuê" confirmed={v.tenantConfirmed} />
                  <ConfirmationLine label="Chủ nhà" confirmed={v.landlordConfirmed} />
                </div>
                {v.result && (
                  <p className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded border border-border px-2 py-1">{v.result}</span>
                    {v.verification && <Status value={v.verification} labels={VERIFICATIONS} />}
                  </p>
                )}
              </div>
              <div className="space-y-2 sm:col-start-2 xl:col-start-auto">
                <button
                  className="ws-button ws-button-primary w-full"
                  disabled={!reportable}
                  onClick={() => onReport(v)}
                >
                  {v.result ? 'Sửa kết quả' : 'Cập nhật kết quả'}
                </button>
                {!reportable && (
                  <p className="text-center text-[11px] text-muted">
                    {v.verification === 'verified'
                      ? 'Đã xác minh · chỉ đọc'
                      : Date.parse(v.at) > Date.parse(snapshot)
                        ? 'Sau giờ hẹn'
                        : 'Cần quyền công việc và hai bên xác nhận'}
                  </p>
                )}
                <button className="ws-button w-full" onClick={() => onDetail(v.id)}>
                  Chi tiết
                </button>
              </div>
            </article>
          );
        })
      ) : (
        <p className="p-6 text-sm text-muted">Chưa có lịch xem phòng trong khoảng này.</p>
      )}
    </div>
  );
}
export function CollaboratorScheduleView() {
  const { viewings, assignments, snapshot } = useCollaboration();
  const [tab, setTab] = useState('today'),
    [propose, setPropose] = useState(false),
    [detail, setDetail] = useState<string | null>(null),
    [result, setResult] = useState<GuidedViewing | null>(null),
    [query, setQuery] = useState(''),
    [status, setStatus] = useState('all');
  const mine = viewings
    .filter((v) =>
      assignments.some(
        (a) => a.id === v.assignmentId && a.collaboratorId === CURRENT_COLLABORATOR_ID,
      ),
    )
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const today = snapshot.slice(0, 10);
  const dayStart = Date.parse(`${today}T00:00:00+07:00`);
  const weekEnd = dayStart + 7 * 86400000;
  const rows = mine.filter((v) =>
    tab === 'today'
      ? v.at.slice(0, 10) === today
      : tab === 'week'
        ? Date.parse(v.at) >= dayStart && Date.parse(v.at) < weekEnd
        : true,
  );
  const past = mine
    .filter(
      (v) =>
        Date.parse(v.at) < dayStart &&
        assignments.some(
          (a) => a.id === v.assignmentId && ['active', 'pending_verification'].includes(a.status),
        ),
    )
    .reverse();
  const listed = usePage(
    mine.filter(
      (v) =>
        (status === 'all' || v.status === status) &&
        normalize(`${v.id} ${v.assignmentId} ${v.listingId} ${v.area}`).includes(normalize(query)),
    ),
    10,
  );
  return (
    <>
      <PageHeading
        title="Lịch dẫn khách"
        description="Theo dõi lịch xem phòng đã trao đổi và ghi lại kết quả sau mỗi buổi xem."
        action={
          <button className="ws-button ws-button-primary" onClick={() => setPropose(true)}>
            <CalendarPlus size={16} />
            Đề xuất lịch
          </button>
        }
      />
      <PreviewGate>
        <div className="space-y-6">
          <Panel>
            <div className="flex flex-wrap items-center justify-between gap-3 p-3">
              <div
                className="flex gap-1 rounded-lg border border-border p-1"
                role="group"
                aria-label="Khoảng lịch dẫn khách"
              >
                {[
                  ['today', 'Hôm nay'],
                  ['week', 'Tuần này'],
                  ['list', 'Danh sách'],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    className={`ws-button !border-0 ${tab === key ? 'ws-button-primary' : ''}`}
                    aria-pressed={tab === key}
                    onClick={() => setTab(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted">
                {formatDate(snapshot)} · {mine.filter((v) => v.at.slice(0, 10) === today).length}{' '}
                lịch xem hôm nay
              </p>
            </div>
          </Panel>
          {tab === 'list' ? (
            <Panel title="Toàn bộ lịch dẫn khách">
              <div className="flex flex-wrap gap-2 p-3">
                <SearchInput
                  value={query}
                  onChange={(v) => {
                    setQuery(v);
                    listed.setPage(1);
                  }}
                  placeholder="Tìm lịch hẹn, công việc, tin đăng..."
                />
                <Filter
                  label="Trạng thái lịch xem"
                  value={status}
                  onChange={(v) => {
                    setStatus(v);
                    listed.setPage(1);
                  }}
                  options={VIEWING_STATES}
                  all="Tất cả trạng thái"
                />
                <button
                  className="ws-link"
                  onClick={() => {
                    setQuery('');
                    setStatus('all');
                    listed.setPage(1);
                  }}
                >
                  Xóa bộ lọc
                </button>
              </div>
              <DataTable
                rows={listed.rows}
                rowKey={(v) => v.id}
                columns={[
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
                    key: 'area',
                    label: 'Khu vực · Tin đăng',
                    render: (v) => (
                      <>
                        {v.area}
                        <p className="text-xs text-muted">{v.listingId}</p>
                      </>
                    ),
                  },
                  { key: 'time', label: 'Thời gian', render: (v) => formatDate(v.at, true) },
                  {
                    key: 'state',
                    label: 'Trạng thái',
                    render: (v) => <Status value={v.status} labels={VIEWING_STATES} />,
                  },
                  { key: 'result', label: 'Kết quả', render: (v) => v.result ?? 'Chưa có kết quả' },
                  {
                    key: 'action',
                    label: 'Thao tác',
                    render: (v) => (
                      <button className="ws-link" onClick={() => setDetail(v.id)}>
                        Chi tiết
                      </button>
                    ),
                  },
                ]}
              />
              <Pagination {...listed} onChange={listed.setPage} noun="lịch hẹn" />
            </Panel>
          ) : (
            <Panel
              title={tab === 'today' ? 'Lịch hôm nay' : 'Lịch tuần này'}
              action={<span className="text-xs text-muted">{formatDate(snapshot)}</span>}
            >
              <ViewingCards rows={rows} onDetail={setDetail} onReport={setResult} />
            </Panel>
          )}
          {tab !== 'list' && (
            <Panel
              title="Buổi xem đã qua"
              action={
                <button className="ws-link text-sm" onClick={() => setTab('list')}>
                  Toàn bộ lịch →
                </button>
              }
            >
              <ViewingCards rows={past} onDetail={setDetail} onReport={setResult} />
            </Panel>
          )}
        </div>
      </PreviewGate>
      {propose && <ProposalDialog onClose={() => setPropose(false)} />}{' '}
      {detail && <ViewingDetail id={detail} onClose={() => setDetail(null)} />}{' '}
      {result && <ResultDialog viewing={result} onClose={() => setResult(null)} />}
    </>
  );
}
