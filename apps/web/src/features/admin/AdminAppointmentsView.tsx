'use client';
import Link from 'next/link';
import { useState } from 'react';
import { CalendarDays, CheckCircle, Headphones, XCircle } from '@/components/ui/icons';
import { AppointmentStatus, UserRole } from '@dwell/types';
import { Alert } from '@/components/ui/Alert';
import { useToast } from '@/components/providers/ToastProvider';
import { useAdmin } from './components/AdminProvider';
import { useOperations } from './components/OperationsProvider';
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
  EventList,
  FilterSelect,
  OperationHeader,
  SearchBox,
  StateBadge,
} from './components/OperationsUI';
import { AppointmentBadge } from './components/UserConversations';
import { adminDate, normalizeSearch } from './config';
import { dueDate, inPeriod, OUTCOMES } from './operations-config';
import type { AdminAppointment } from './types';
import type { AppointmentCare } from './operations-types';
const statuses = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  COMPLETED: 'Đã hoàn thành',
  CANCELLED: 'Đã hủy',
};
export function AdminAppointmentsView() {
  const { appointments, conversations, listings, users, snapshot } = useAdmin();
  const { care, saveCare, events } = useOperations();
  const { notify } = useToast();
  const [period, setPeriod] = useState('30'),
    [query, setQuery] = useState(''),
    [status, setStatus] = useState('all'),
    [outcome, setOutcome] = useState('all'),
    [careFilter, setCareFilter] = useState('all'),
    [sort, setSort] = useState('new'),
    [queueFilter, setQueueFilter] = useState('due');
  const [detail, setDetail] = useState<AdminAppointment | null>(null),
    [editing, setEditing] = useState(false),
    [note, setNote] = useState(''),
    [result, setResult] = useState<AppointmentCare['outcome']>('unknown'),
    [assignee, setAssignee] = useState(''),
    [done, setDone] = useState(false),
    [error, setError] = useState('');
  const related = (a: AdminAppointment) => {
    const thread = conversations.find((c) => c.id === a.conversationId);
    const listing = listings.find((l) => l.id === thread?.listingId);
    const tenant = users.find(
      (u) => u.id === (thread?.role === UserRole.TENANT ? thread.userId : thread?.otherUserId),
    );
    const owner = users.find((u) => u.id === listing?.ownerId);
    return { thread, listing, tenant, owner };
  };
  const careFor = (a: AdminAppointment) => care.find((c) => c.appointmentId === a.id)!;
  const due = (c: AppointmentCare) =>
    Boolean(c.occurredAt && Date.parse(dueDate(c.occurredAt)!) <= Date.parse(snapshot));
  const queue = usePage(
    appointments
      .filter((a) => {
        const c = careFor(a);
        return (
          due(c) &&
          (queueFilter === 'all' ||
            (queueFilter === 'due' && !c.done) ||
            (queueFilter === 'done' && c.done))
        );
      })
      .sort((a, b) => Date.parse(careFor(a).occurredAt!) - Date.parse(careFor(b).occurredAt!)),
    5,
  );
  const metrics = appointments.filter((a) =>
    inPeriod(careFor(a).createdAt, snapshot, Number(period)),
  );
  const all = appointments
    .filter((a) => {
      const r = related(a),
        c = careFor(a);
      return (
        (status === 'all' || a.status === status) &&
        (outcome === 'all' || c.outcome === outcome) &&
        (careFilter === 'all' ||
          (careFilter === 'due' && due(c) && !c.done) ||
          (careFilter === 'done' && c.done) ||
          (careFilter === 'not_due' && !due(c))) &&
        normalizeSearch(
          `${a.id} ${r.listing?.id} ${r.listing?.title} ${r.tenant?.id} ${r.tenant?.fullName} ${r.owner?.fullName}`,
        ).includes(normalizeSearch(query))
      );
    })
    .sort((a, b) =>
      sort === 'new'
        ? Date.parse(careFor(b).createdAt) - Date.parse(careFor(a).createdAt)
        : Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt),
    );
  const page = usePage(all, 10);
  function open(a: AdminAppointment, edit = false) {
    const c = careFor(a);
    setDetail(a);
    setEditing(edit);
    setNote('');
    setResult(c.outcome);
    setAssignee(c.assignee);
    setDone(c.done);
    setError('');
  }
  function reset() {
    setQuery('');
    setStatus('all');
    setOutcome('all');
    setCareFilter('all');
    setSort('new');
    page.setPage(1);
  }
  const person = (id: string | undefined) => {
    const u = users.find((u) => u.id === id);
    return u ? (
      <Link href={`/admin/users/${u.id}`}>
        {u.fullName}
        <p className="mt-1 text-xs text-muted">{u.id}</p>
      </Link>
    ) : (
      'Chưa có'
    );
  };
  return (
    <div className="space-y-4">
      <OperationHeader
        title="Danh sách lịch hẹn"
        description="Theo dõi lịch xem phòng, kết quả thuê và hoạt động chăm sóc khách hàng."
      />
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
        <p>Ba chỉ số đầu tính theo ngày tạo lịch hẹn.</p>
        <label className="flex items-center gap-2">
          Thời gian thống kê
          <select
            className="admin-input !w-auto"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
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
        <StatCard
          label="Tổng lịch hẹn"
          value={metrics.length}
          icon={CalendarDays}
          note="Tạo trong khoảng thời gian đã chọn"
        />
        <StatCard
          label="Thành công"
          value={metrics.filter((a) => careFor(a).outcome === 'success').length}
          icon={CheckCircle}
          note="Khách đã thuê phòng"
        />
        <StatCard
          label="Chưa thành công"
          value={metrics.filter((a) => careFor(a).outcome === 'unsuccessful').length}
          icon={XCircle}
          note="Khách không thuê phòng"
        />
        <StatCard
          label="Cần chăm sóc"
          value={care.filter((c) => due(c) && !c.done).length}
          icon={Headphones}
          note="Đã đến hạn, chưa hoàn tất · mọi thời gian"
        />
      </div>
      <Panel
        title="Danh sách cần chăm sóc"
        description="Khách thuê đến hạn liên hệ sau 5 ngày kể từ buổi xem phòng đã diễn ra."
        action={
          <FilterSelect
            label="Lọc công việc chăm sóc"
            value={queueFilter}
            onChange={(v) => {
              setQueueFilter(v);
              queue.setPage(1);
            }}
            all="Tất cả công việc"
            options={{ due: 'Cần chăm sóc', done: 'Đã hoàn tất' }}
          />
        }
        footer="Không tính lịch tương lai, lịch hủy trước buổi xem hoặc lịch chưa có căn cứ buổi xem đã diễn ra vào mốc D+5."
      >
        <DataTable
          rows={queue.rows}
          rowKey={(a) => a.id}
          columns={[
            { key: 'tenant', label: 'Khách thuê', render: (a) => person(related(a).tenant?.id) },
            {
              key: 'listing',
              label: 'Phòng đã xem',
              render: (a) => (
                <div className="max-w-60">
                  <p className="truncate">{related(a).listing?.title}</p>
                  <p className="text-xs text-muted">{related(a).listing?.id}</p>
                </div>
              ),
            },
            {
              key: 'date',
              label: 'Ngày xem',
              render: (a) => adminDate(careFor(a).occurredAt, true),
            },
            {
              key: 'due',
              label: 'Hạn chăm sóc',
              render: (a) => adminDate(dueDate(careFor(a).occurredAt)),
            },
            {
              key: 'state',
              label: 'Trạng thái',
              render: (a) => (
                <Badge tone={careFor(a).done ? 'success' : 'danger'}>
                  {careFor(a).done ? 'Đã hoàn tất' : 'Đến hạn / quá hạn'}
                </Badge>
              ),
            },
            {
              key: 'staff',
              label: 'Phụ trách',
              render: (a) =>
                careFor(a).assignee || <span className="text-muted">Chưa phân công</span>,
            },
            {
              key: 'action',
              label: 'Thao tác',
              render: (a) => (
                <button className="admin-link whitespace-nowrap" onClick={() => open(a, true)}>
                  Chăm sóc
                </button>
              ),
            },
          ]}
        />
        <Pagination {...queue} onChange={queue.setPage} noun="công việc" />
      </Panel>
      <Panel
        title="Tất cả lịch hẹn"
        description="Tra cứu lịch xem phòng, trạng thái cuộc hẹn và kết quả chăm sóc khách hàng."
        action={<span className="text-xs text-muted">{appointments.length} lịch hẹn</span>}
        footer="Lịch do hai bên tạo và xác nhận. Quản trị chỉ tra cứu, không xác nhận, đổi giờ hay hủy lịch thay hai bên."
      >
        <div className="flex flex-wrap gap-2 border-b border-border p-4">
          <SearchBox
            value={query}
            onChange={(v) => {
              setQuery(v);
              page.setPage(1);
            }}
            placeholder="Tìm Appointment ID, Listing ID hoặc người thuê..."
          />
          <FilterSelect
            label="Trạng thái lịch hẹn"
            value={status}
            onChange={(v) => {
              setStatus(v);
              page.setPage(1);
            }}
            options={statuses}
            all="Tất cả trạng thái"
          />
          <FilterSelect
            label="Kết quả lịch hẹn"
            value={outcome}
            onChange={(v) => {
              setOutcome(v);
              page.setPage(1);
            }}
            options={OUTCOMES}
            all="Tất cả kết quả"
          />
          <FilterSelect
            label="Tình trạng chăm sóc"
            value={careFilter}
            onChange={(v) => {
              setCareFilter(v);
              page.setPage(1);
            }}
            options={{
              due: 'Cần chăm sóc',
              done: 'Đã hoàn tất',
              not_due: 'Chưa đến hạn / chưa diễn ra',
            }}
            all="Tất cả chăm sóc"
          />
          <select
            aria-label="Sắp xếp lịch hẹn"
            className="admin-input sm:!w-auto"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              page.setPage(1);
            }}
          >
            <option value="new">Mới tạo gần đây</option>
            <option value="scheduled">Thời gian hẹn tăng dần</option>
          </select>
          <button className="admin-link" onClick={reset}>
            Xóa bộ lọc
          </button>
        </div>
        <DataTable
          rows={page.rows}
          rowKey={(a) => a.id}
          minWidth="min-w-[1050px]"
          columns={[
            {
              key: 'id',
              label: 'Lịch hẹn',
              render: (a) => (
                <>
                  {a.id}
                  <p className="mt-1 text-xs text-muted">Tạo {adminDate(careFor(a).createdAt)}</p>
                </>
              ),
            },
            {
              key: 'listing',
              label: 'Tin đăng',
              render: (a) => (
                <Link
                  href={`/admin/moderation/${related(a).listing?.id}`}
                  className="block max-w-60"
                >
                  <p className="truncate">{related(a).listing?.title}</p>
                  <p className="text-xs text-muted">{related(a).listing?.id}</p>
                </Link>
              ),
            },
            { key: 'tenant', label: 'Người thuê', render: (a) => person(related(a).tenant?.id) },
            { key: 'owner', label: 'Chủ nhà', render: (a) => person(related(a).owner?.id) },
            {
              key: 'time',
              label: 'Thời gian hẹn',
              render: (a) => (
                <>
                  {adminDate(a.scheduledAt, true)}
                  <p className="mt-1 text-xs text-muted">
                    {careFor(a).occurredAt
                      ? 'Đã ghi nhận buổi xem'
                      : a.status === AppointmentStatus.CONFIRMED
                        ? 'Chưa xác minh buổi xem'
                        : a.proposedTime
                          ? 'Giờ đề xuất'
                          : 'Theo lịch hẹn'}
                  </p>
                </>
              ),
            },
            {
              key: 'state',
              label: 'Trạng thái',
              render: (a) => <AppointmentBadge appointment={a} />,
            },
            {
              key: 'outcome',
              label: 'Kết quả',
              render: (a) => <StateBadge value={careFor(a).outcome} labels={OUTCOMES} />,
            },
            {
              key: 'action',
              label: 'Thao tác',
              render: (a) => (
                <button className="admin-link whitespace-nowrap" onClick={() => open(a)}>
                  Xem chi tiết
                </button>
              ),
            },
          ]}
        />
        <Pagination {...page} onChange={page.setPage} noun="lịch hẹn" />
      </Panel>
      {detail && (
        <AdminDialog
          open
          wide
          title={`${editing ? 'Chăm sóc' : 'Chi tiết lịch hẹn'} · ${detail.id}`}
          onClose={() => setDetail(null)}
        >
          <DetailRows
            rows={[
              ['Tin đăng', related(detail).listing?.title],
              ['Người thuê', related(detail).tenant?.fullName],
              ['Chủ nhà', related(detail).owner?.fullName],
              ['Giờ hẹn', adminDate(detail.scheduledAt, true)],
              ['Trạng thái', <AppointmentBadge key="state" appointment={detail} />],
              [
                'Buổi xem thực tế',
                careFor(detail).occurredAt
                  ? adminDate(careFor(detail).occurredAt, true)
                  : 'Chưa ghi nhận',
              ],
              [
                'Hạn chăm sóc',
                dueDate(careFor(detail).occurredAt)
                  ? adminDate(dueDate(careFor(detail).occurredAt))
                  : 'Chưa đủ điều kiện',
              ],
              ['Kết quả thuê', OUTCOMES[careFor(detail).outcome]],
            ]}
          />
          {editing && (
            <form
              className="mt-5 space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (note.trim().length < 10) {
                  setError('Ghi nội dung trao đổi ít nhất 10 ký tự.');
                  return;
                }
                saveCare(detail.id, result, assignee, done, note);
                setDetail(null);
                notify({ message: 'Đã lưu kết quả chăm sóc trong bản mẫu.' });
              }}
            >
              <Alert>Ghi nhận trao đổi mẫu; không gửi cuộc gọi hay tin nhắn thật.</Alert>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm">
                  Kết quả thuê
                  <select
                    className="admin-input mt-2"
                    value={result}
                    onChange={(e) => setResult(e.target.value as AppointmentCare['outcome'])}
                  >
                    {Object.entries(OUTCOMES).map(([k, v]) => (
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
                    value={assignee}
                    onChange={(e) => setAssignee(e.target.value)}
                  >
                    {['', 'Nguyễn Thu Trang', 'Lê Quốc Bảo', 'Phạm Ngọc Hà'].map((s) => (
                      <option key={s} value={s}>
                        {s || 'Chưa phân công'}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="block text-sm">
                Nội dung trao đổi *
                <textarea
                  className="admin-input mt-2"
                  rows={3}
                  maxLength={2000}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={done} onChange={(e) => setDone(e.target.checked)} />
                Hoàn tất công việc chăm sóc
              </label>
              {error && <Alert tone="error">{error}</Alert>}
              <button className="admin-button admin-button-primary">Lưu kết quả chăm sóc</button>
            </form>
          )}
          <h3 className="mt-6 border-t border-border pt-4 font-medium">Lịch sử chăm sóc</h3>
          <EventList events={events.filter((e) => e.recordId === detail.id)} />
        </AdminDialog>
      )}
    </div>
  );
}
