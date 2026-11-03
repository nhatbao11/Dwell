'use client';
import Link from 'next/link';
import { useState } from 'react';
import { CheckCircle, Clock3, Inbox, MessageSquare } from '@/components/ui/icons';
import { Alert } from '@/components/ui/Alert';
import { useToast } from '@/components/providers/ToastProvider';
import { useAdmin } from './components/AdminProvider';
import { useFeedback } from '@/features/feedback/components/FeedbackProvider';
import {
  AdminDialog,
  Badge,
  DataTable,
  DetailRows,
  Panel,
  Pagination,
  StatCard,
  usePage,
} from './components/AdminUI';
import {
  handleTabKey,
  Bars,
  EventList,
  FilterSelect,
  OperationHeader,
  SearchBox,
  StateBadge,
} from './components/OperationsUI';
import { AUDIENCES, CATEGORIES, FEEDBACK_STATES, PRIORITIES, inPeriod } from './operations-config';
import { ADMIN_NAME, adminDate, normalizeSearch } from './config';
import type { FeedbackRecord, FeedbackState, Priority } from './operations-types';
const tabs = ['Tất cả phản hồi', 'Cần xử lý', 'Báo cáo & chất lượng'];
export function AdminFeedbackView() {
  const { records: feedback, events, snapshot, adminUpdate: updateFeedback } = useFeedback();
  const { users, listings } = useAdmin();
  const { notify } = useToast();
  const [tab, setTab] = useState(0),
    [period, setPeriod] = useState('30'),
    [query, setQuery] = useState(''),
    [role, setRole] = useState('all'),
    [category, setCategory] = useState('all'),
    [status, setStatus] = useState('all'),
    [priority, setPriority] = useState('all'),
    [staff, setStaff] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null),
    [body, setBody] = useState(''),
    [kind, setKind] = useState<'reply' | 'note' | 'status'>('reply'),
    [nextState, setNextState] = useState<FeedbackState>('new'),
    [nextPriority, setNextPriority] = useState<Priority>('normal'),
    [nextStaff, setNextStaff] = useState(''),
    [error, setError] = useState('');
  const selected = feedback.find((f) => f.id === selectedId);
  const periodRows = feedback.filter((f) => inPeriod(f.createdAt, snapshot, Number(period)));
  const active = (f: FeedbackRecord) => !['resolved', 'closed'].includes(f.status);
  const filtered = periodRows
    .filter(
      (f) =>
        (tab !== 1 || active(f)) &&
        (role === 'all' || f.role === role) &&
        (category === 'all' || f.category === category) &&
        (status === 'all' || f.status === status) &&
        (priority === 'all' || f.priority === priority) &&
        (staff === 'all' ||
          (staff === 'me' && f.assignee === ADMIN_NAME) ||
          (staff === 'unassigned' && !f.assignee)) &&
        normalizeSearch(
          `${f.id} ${f.subject} ${f.userId} ${users.find((u) => u.id === f.userId)?.fullName ?? f.senderName}`,
        ).includes(normalizeSearch(query)),
    )
    .sort((a, b) =>
      tab === 1
        ? ['urgent', 'high', 'normal', 'low'].indexOf(a.priority) -
            ['urgent', 'high', 'normal', 'low'].indexOf(b.priority) ||
          Date.parse(a.updatedAt) - Date.parse(b.updatedAt)
        : Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
    );
  const page = usePage(filtered, 10);
  function open(f: FeedbackRecord) {
    setSelectedId(f.id);
    setNextState(f.status);
    setNextPriority(f.priority);
    setNextStaff(f.assignee);
    setBody('');
    setKind('reply');
    setError('');
  }
  function reset() {
    setQuery('');
    setRole('all');
    setCategory('all');
    setStatus('all');
    setPriority('all');
    setStaff('all');
    page.setPage(1);
  }
  const groupStats = Object.entries(CATEGORIES)
    .map(([id, label]) => {
      const list = periodRows.filter((f) => f.category === id);
      const resolved = list.filter((f) => f.resolvedAt);
      return {
        id,
        label,
        total: list.length,
        resolved: resolved.length,
        active: list.filter(active).length,
        average: resolved.length
          ? resolved.reduce(
              (sum, f) => sum + (Date.parse(f.resolvedAt!) - Date.parse(f.createdAt)) / 3600000,
              0,
            ) / resolved.length
          : null,
      };
    })
    .filter((g) => g.total);
  const satisfaction = feedback.filter(
    (f) =>
      f.satisfaction !== null && f.resolvedAt && inPeriod(f.resolvedAt, snapshot, Number(period)),
  );
  const resolutionRows = feedback.filter(
    (f) => f.resolvedAt && inPeriod(f.resolvedAt, snapshot, Number(period)),
  );
  const trend = Array.from({ length: 14 }, (_, i) => {
    const date = new Date(Date.parse(snapshot) - (13 - i) * 86400000).toISOString().slice(0, 10);
    return {
      label: date.slice(5).split('-').reverse().join('/'),
      value: periodRows.filter((f) => f.createdAt.slice(0, 10) === date).length,
    };
  });
  return (
    <div className="space-y-4">
      <OperationHeader
        title="Phản hồi người dùng"
        description="Tiếp nhận và xử lý phản hồi từ bên đi thuê và bên cho thuê."
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Phản hồi người dùng"
          className="flex max-w-full gap-1 overflow-x-auto border-b border-border"
        >
          {tabs.map((label, i) => (
            <button
              key={label}
              role="tab"
              aria-selected={tab === i}
              tabIndex={tab === i ? 0 : -1}
              onKeyDown={(event) => handleTabKey(event, i, tabs.length, setTab)}
              aria-controls={`feedback-panel-${i}`}
              id={`feedback-tab-${i}`}
              onClick={() => {
                setTab(i);
                page.setPage(1);
              }}
              className={`shrink-0 border-b-2 px-3 py-3 text-sm ${tab === i ? 'border-gold font-semibold' : 'border-transparent text-muted'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs text-muted">
          Thời gian
          <select
            aria-label="Thời gian phản hồi"
            className="admin-input !w-auto"
            value={period}
            onChange={(e) => {
              setPeriod(e.target.value);
              page.setPage(1);
            }}
          >
            {[7, 30, 90, 0].map((d) => (
              <option key={d} value={d}>
                {d ? `${d} ngày gần đây` : 'Tất cả thời gian'}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Tổng phản hồi" value={periodRows.length} icon={Inbox} />
        <StatCard label="Cần xử lý" value={periodRows.filter(active).length} icon={Clock3} />
        <StatCard
          label="Mới tiếp nhận"
          value={periodRows.filter((f) => f.status === 'new').length}
          icon={MessageSquare}
        />
        <StatCard
          label="Đã giải quyết / đóng"
          value={periodRows.filter((f) => !active(f)).length}
          icon={CheckCircle}
        />
      </div>
      <div role="tabpanel" id={`feedback-panel-${tab}`} aria-labelledby={`feedback-tab-${tab}`}>
        {tab !== 2 ? (
          <Panel
            title={tab === 1 ? 'Hàng đợi cần xử lý' : 'Danh sách phản hồi'}
            description={
              tab === 1
                ? 'Ưu tiên khẩn cấp, sau đó theo lần cập nhật cũ nhất.'
                : 'Theo dõi nội dung, phân công và tiến độ xử lý.'
            }
            footer="Chưa cấu hình SLA nên không gắn nhãn quá hạn. Thời gian chờ tính từ lần cập nhật gần nhất."
          >
            <div className="flex flex-wrap gap-2 border-b border-border p-4">
              <SearchBox
                value={query}
                onChange={(v) => {
                  setQuery(v);
                  page.setPage(1);
                }}
                placeholder="Tìm Feedback ID, User ID hoặc nội dung..."
              />
              {[
                ['Vai trò', role, setRole, AUDIENCES, 'Tất cả vai trò'],
                ['Nhóm phản hồi', category, setCategory, CATEGORIES, 'Tất cả nhóm'],
                ['Trạng thái phản hồi', status, setStatus, FEEDBACK_STATES, 'Tất cả trạng thái'],
                ['Độ ưu tiên', priority, setPriority, PRIORITIES, 'Tất cả ưu tiên'],
                [
                  'Người phụ trách',
                  staff,
                  setStaff,
                  { me: ADMIN_NAME, unassigned: 'Chưa phân công' },
                  'Tất cả phụ trách',
                ],
              ].map(([label, value, setter, options, all]) => (
                <FilterSelect
                  key={String(label)}
                  label={String(label)}
                  value={String(value)}
                  onChange={(v) => {
                    (setter as (v: string) => void)(v);
                    page.setPage(1);
                  }}
                  options={options as Record<string, string>}
                  all={String(all)}
                />
              ))}
              <button className="admin-link" onClick={reset}>
                Xóa bộ lọc
              </button>
            </div>
            <DataTable
              rows={page.rows}
              rowKey={(f) => f.id}
              minWidth="min-w-[1100px]"
              columns={[
                {
                  key: 'id',
                  label: 'Phản hồi',
                  render: (f) => <span className="text-xs font-medium">{f.id}</span>,
                },
                {
                  key: 'sender',
                  label: 'Người gửi',
                  render: (f) => (
                    <div>
                      {users.some((u) => u.id === f.userId) ? (
                        <Link href={`/admin/users/${f.userId}`}>
                          {users.find((u) => u.id === f.userId)?.fullName}
                        </Link>
                      ) : (
                        <span>{f.senderName}</span>
                      )}
                      <p className="mt-1 text-xs text-muted">
                        {AUDIENCES[f.role]} · {f.userId}
                      </p>
                    </div>
                  ),
                },
                {
                  key: 'subject',
                  label: 'Tiêu đề / Nhóm',
                  render: (f) => (
                    <div className="max-w-72">
                      <p className="line-clamp-2 font-medium">{f.subject}</p>
                      <p className="mt-1 text-xs text-muted">
                        {CATEGORIES[f.category as keyof typeof CATEGORIES]}
                      </p>
                    </div>
                  ),
                },
                {
                  key: 'priority',
                  label: 'Ưu tiên',
                  render: (f) => <StateBadge value={f.priority} labels={PRIORITIES} />,
                },
                {
                  key: 'state',
                  label: 'Trạng thái',
                  render: (f) => <StateBadge value={f.status} labels={FEEDBACK_STATES} />,
                },
                {
                  key: 'staff',
                  label: 'Phụ trách',
                  render: (f) => f.assignee || <span className="text-muted">Chưa phân công</span>,
                },
                {
                  key: 'updated',
                  label: tab === 1 ? 'Thời gian chờ' : 'Cập nhật',
                  render: (f) =>
                    tab === 1 ? (
                      <>
                        {Math.max(
                          0,
                          Math.floor((Date.parse(snapshot) - Date.parse(f.updatedAt)) / 3600000),
                        )}{' '}
                        giờ<p className="text-xs text-muted">Từ {adminDate(f.updatedAt, true)}</p>
                      </>
                    ) : (
                      adminDate(f.updatedAt, true)
                    ),
                },
                {
                  key: 'action',
                  label: 'Thao tác',
                  render: (f) => (
                    <button className="admin-link whitespace-nowrap" onClick={() => open(f)}>
                      Xem chi tiết
                    </button>
                  ),
                },
              ]}
            />
            <Pagination {...page} onChange={page.setPage} noun="phản hồi" />
          </Panel>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-4 xl:grid-cols-2">
              <Panel title="Phản hồi trong 14 ngày gần nhất">
                <Bars rows={trend} />
              </Panel>
              <div className="space-y-4">
                <Panel title="Theo nhóm phản hồi">
                  <Bars rows={groupStats.map((g) => ({ label: g.label, value: g.total }))} />
                </Panel>
                <Panel title="Theo vai trò">
                  <Bars
                    rows={Object.entries(AUDIENCES).map(([id, label]) => ({
                      label,
                      value: periodRows.filter((f) => f.role === id).length,
                    }))}
                  />
                </Panel>
              </div>
            </div>
            <div className="grid gap-4 xl:grid-cols-2">
              <Panel title="Theo trạng thái">
                <Bars
                  rows={Object.entries(FEEDBACK_STATES).map(([id, label]) => ({
                    label,
                    value: periodRows.filter((f) => f.status === id).length,
                  }))}
                />
              </Panel>
              <Panel
                title="Chất lượng xử lý"
                description="Tính theo mốc giải quyết nằm trong khoảng đã chọn."
              >
                <DetailRows
                  rows={[
                    ['Đã giải quyết trong kỳ', String(resolutionRows.length)],
                    [
                      'Thời gian xử lý trung bình',
                      resolutionRows.length
                        ? `${(resolutionRows.reduce((sum, f) => sum + (Date.parse(f.resolvedAt!) - Date.parse(f.createdAt)) / 3600000, 0) / resolutionRows.length).toFixed(1)} giờ`
                        : 'Chưa có',
                    ],
                    [
                      'Điểm hài lòng',
                      satisfaction.length
                        ? `${(satisfaction.reduce((sum, f) => sum + f.satisfaction!, 0) / satisfaction.length).toFixed(1)}/5`
                        : 'Chưa có đánh giá',
                    ],
                    ['Số đánh giá', String(satisfaction.length)],
                  ]}
                />
                <p className="p-5 text-xs leading-5 text-muted">
                  Mức hài lòng là dữ liệu mẫu từ phản hồi đã giải quyết; bản dựng chưa có thời điểm
                  đánh giá riêng để phân tích theo tuần.
                </p>
              </Panel>
            </div>
            <Panel title="Nhóm vấn đề thường gặp">
              <DataTable
                rows={groupStats}
                rowKey={(g) => g.id}
                columns={[
                  { key: 'label', label: 'Nhóm vấn đề', render: (g) => g.label },
                  { key: 'total', label: 'Số phản hồi', render: (g) => g.total },
                  {
                    key: 'share',
                    label: 'Tỷ trọng',
                    render: (g) =>
                      `${periodRows.length ? ((g.total / periodRows.length) * 100).toFixed(1) : 0}%`,
                  },
                  { key: 'resolved', label: 'Đã giải quyết', render: (g) => g.resolved },
                  { key: 'active', label: 'Đang xử lý', render: (g) => g.active },
                  {
                    key: 'average',
                    label: 'Thời gian xử lý TB',
                    render: (g) => (g.average === null ? 'Chưa có' : `${g.average.toFixed(1)} giờ`),
                  },
                ]}
              />
            </Panel>
          </div>
        )}
      </div>
      {selected && (
        <AdminDialog
          open
          wide
          title={`Phản hồi · ${selected.id}`}
          onClose={() => setSelectedId(null)}
        >
          <div className="space-y-5">
            <div>
              <div className="flex flex-wrap gap-2">
                <Badge>{AUDIENCES[selected.role]}</Badge>
                <StateBadge value={selected.status} labels={FEEDBACK_STATES} />
                <StateBadge value={selected.priority} labels={PRIORITIES} />
              </div>
              <h2 className="mt-3 text-xl font-semibold">{selected.subject}</h2>
              <p className="mt-1 text-xs text-muted">
                {users.find((u) => u.id === selected.userId)?.fullName ?? selected.senderName} ·{' '}
                {selected.userId} · {adminDate(selected.createdAt, true)}
              </p>
            </div>
            <section className="space-y-3 border-y border-border py-4">
              <h3 className="text-sm font-semibold">Nội dung phản hồi</h3>
              <p className="whitespace-pre-wrap text-sm leading-7">{selected.description}</p>
              <h3 className="text-sm font-semibold">Mong muốn hỗ trợ</h3>
              <p className="text-sm leading-6">{selected.expected || 'Chưa cung cấp'}</p>
              {!!selected.refs?.length && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold">Tham chiếu người gửi cung cấp</h3>
                  {selected.refs.map((r) => (
                    <p key={`${r.type}-${r.id}`} className="rounded-lg bg-slate-50 p-3 text-sm">
                      <span className="font-medium">{r.id}</span> · {r.name}
                      <span className="mt-1 block text-xs text-muted">{r.extra}</span>
                    </p>
                  ))}
                </div>
              )}
              {selected.referenceId && (
                <div className="rounded-lg bg-slate-50 p-3 text-sm">
                  <Link className="admin-link" href={`/admin/moderation/${selected.referenceId}`}>
                    {selected.referenceId} ·{' '}
                    {listings.find((l) => l.id === selected.referenceId)?.title} →
                  </Link>
                  <p className="text-xs text-muted">
                    Tham chiếu trong bộ dữ liệu minh họa. Xử lý phản hồi không thay đổi tin đăng.
                  </p>
                </div>
              )}
            </section>
            <section>
              <h3 className="font-medium">Trao đổi và lịch sử xử lý</h3>
              <EventList events={events.filter((e) => e.recordId === selected.id)} />
              {selected.resolvedAt && (
                <p className="text-xs text-muted">
                  Giải quyết trong hồ sơ ban đầu: {adminDate(selected.resolvedAt, true)}
                </p>
              )}
            </section>
            {selected.status === 'closed' ? (
              <Alert>Phản hồi đã đóng. Lịch sử chỉ đọc.</Alert>
            ) : (
              <form
                className="space-y-4 border-t border-border pt-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (body.trim().length < 10) {
                    setError('Nhập nội dung ít nhất 10 ký tự để lưu vào lịch sử.');
                    return;
                  }
                  updateFeedback(
                    selected.id,
                    { status: nextState, priority: nextPriority, assignee: nextStaff },
                    body,
                    kind,
                  );
                  setBody('');
                  setError('');
                  notify({
                    message:
                      kind === 'reply'
                        ? 'Đã lưu câu trả lời mẫu; không gửi thông báo thật.'
                        : 'Đã lưu cập nhật phản hồi.',
                  });
                }}
              >
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="text-sm">
                    Trạng thái
                    <select
                      className="admin-input mt-2"
                      value={nextState}
                      onChange={(e) => setNextState(e.target.value as FeedbackState)}
                    >
                      {Object.entries(FEEDBACK_STATES)
                        .filter(([k]) => k !== 'closed' || selected.status === 'resolved')
                        .map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label className="text-sm">
                    Ưu tiên
                    <select
                      className="admin-input mt-2"
                      value={nextPriority}
                      onChange={(e) => setNextPriority(e.target.value as Priority)}
                    >
                      {Object.entries(PRIORITIES).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-sm">
                    Phụ trách
                    <select
                      className="admin-input mt-2"
                      value={nextStaff}
                      onChange={(e) => setNextStaff(e.target.value)}
                    >
                      {['', ADMIN_NAME, 'Lê Quốc Bảo', 'Phạm Ngọc Hà'].map((s) => (
                        <option key={s} value={s}>
                          {s || 'Chưa phân công'}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className="block text-sm">
                  Loại nội dung
                  <select
                    className="admin-input mt-2"
                    value={kind}
                    onChange={(e) => setKind(e.target.value as typeof kind)}
                  >
                    <option value="reply">Trả lời người dùng (mẫu)</option>
                    <option value="note">Ghi chú nội bộ</option>
                    <option value="status">Lý do cập nhật trạng thái</option>
                  </select>
                </label>
                <label className="block text-sm">
                  {nextState === 'resolved'
                    ? 'Kết quả giải quyết *'
                    : nextState === 'waiting_for_user'
                      ? 'Nội dung cần bổ sung *'
                      : 'Nội dung *'}
                  <textarea
                    className="admin-input mt-2"
                    rows={4}
                    maxLength={3000}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                  />
                </label>
                {error && <Alert tone="error">{error}</Alert>}
                <p className="text-xs text-muted">
                  Câu trả lời được lưu trong dữ liệu mẫu; không gửi tin nhắn hoặc thông báo thật.
                </p>
                <button className="admin-button admin-button-primary">Lưu cập nhật phản hồi</button>
              </form>
            )}
          </div>
        </AdminDialog>
      )}
    </div>
  );
}
