'use client';
import { formatListingPrice } from '@/lib/format';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, CheckCircle, Headphones, XCircle } from '@/components/ui/icons';
import { Alert } from '@/components/ui/Alert';
import { useToast } from '@/components/providers/ToastProvider';
import { accessRequest, useSession } from '@/lib/auth-session';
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
import { adminDate, normalizeSearch } from './config';
import { dueDate, inPeriod, OUTCOMES } from './operations-config';
import type { OperationEvent } from './operations-types';

type CareOutcome = 'unknown' | 'success' | 'unsuccessful';

interface AdminAppointmentRecord {
  id: string;
  conversationId: string;
  listingId: string;
  roomId: string;
  scheduledAt: string;
  note: string;
  status: string;
  version: number;
  confirmedAt: string | null;
  cancelledAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  listing: {
    id: string;
    title: string;
    locationLabel: string;
    basePriceMonthly: number | null;
    priceLabel?: string | null;
  };
  tenant: {
    id: string;
    fullName: string;
    email: string;
    phone: string;
  };
  landlord: {
    id: string;
    fullName: string;
    email: string;
    phone: string;
  };
  proposedBy: {
    id: string;
    fullName: string;
  };
  care: {
    outcome: CareOutcome;
    assignee: string;
    done: boolean;
    updatedAt: string | null;
  };
  careEvents: OperationEvent[];
}

interface AdminAppointmentsPayload {
  items: AdminAppointmentRecord[];
  admins: { id: string; fullName: string }[];
  snapshot: string;
}

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Chờ xác nhận',
  RESCHEDULE_PROPOSED: 'Đề xuất đổi lịch',
  CONFIRMED: 'Đã xác nhận',
  COMPLETED: 'Đã hoàn thành',
  DECLINED: 'Đã từ chối',
  CANCELLED: 'Đã hủy',
};

function RealAppointmentBadge({ status }: { status: string }) {
  const tone =
    status === 'CONFIRMED' || status === 'COMPLETED'
      ? 'success'
      : status === 'PENDING' || status === 'RESCHEDULE_PROPOSED'
        ? 'warning'
        : 'danger';
  return <Badge tone={tone}>{STATUS_LABELS[status] ?? status}</Badge>;
}

function getOccurredAt(a: AdminAppointmentRecord, snapshotIso: string): string | null {
  if (a.completedAt) return a.completedAt;
  if (a.status === 'CONFIRMED' && Date.parse(a.scheduledAt) <= Date.parse(snapshotIso)) {
    return a.scheduledAt;
  }
  return null;
}

export function AdminAppointmentsView() {
  const { session } = useSession();
  const { notify } = useToast();

  const [appointments, setAppointments] = useState<AdminAppointmentRecord[]>([]);
  const [admins, setAdmins] = useState<{ id: string; fullName: string }[]>([]);
  const [snapshot, setSnapshot] = useState('1970-01-01T00:00:00.000Z');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);

  const [period, setPeriod] = useState('30');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [outcome, setOutcome] = useState('all');
  const [careFilter, setCareFilter] = useState('all');
  const [sort, setSort] = useState('new');
  const [queueFilter, setQueueFilter] = useState('due');

  const [detailId, setDetailId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState('');
  const [result, setResult] = useState<CareOutcome>('unknown');
  const [assignee, setAssignee] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const response = await accessRequest<AdminAppointmentsPayload>(
        '/admin/appointments',
        'GET',
        undefined,
        { resource: 'communications', cache: false },
      );
      if (response.data) {
        setAppointments(response.data.items);
        setAdmins(response.data.admins);
        setSnapshot(response.data.snapshot);
      }
    } catch (cause) {
      setLoadError(cause instanceof Error ? cause.message : 'Không tải được danh sách lịch hẹn.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void loadData();
    });
  }, [loadData]);

  const detail = appointments.find((item) => item.id === detailId) ?? null;

  const isDue = (a: AdminAppointmentRecord) => {
    const occurredAt = getOccurredAt(a, snapshot);
    if (!occurredAt) return false;
    const dueIso = dueDate(occurredAt);
    return Boolean(dueIso && Date.parse(dueIso) <= Date.parse(snapshot));
  };

  const queue = usePage(
    appointments
      .filter((a) => {
        const due = isDue(a);
        return (
          due &&
          (queueFilter === 'all' ||
            (queueFilter === 'due' && !a.care.done) ||
            (queueFilter === 'done' && a.care.done))
        );
      })
      .sort(
        (a, b) => Date.parse(getOccurredAt(a, snapshot)!) - Date.parse(getOccurredAt(b, snapshot)!),
      ),
    5,
  );

  const metrics = appointments.filter((a) => inPeriod(a.createdAt, snapshot, Number(period)));

  const all = appointments
    .filter((a) => {
      const due = isDue(a);
      return (
        (status === 'all' || a.status === status) &&
        (outcome === 'all' || a.care.outcome === outcome) &&
        (careFilter === 'all' ||
          (careFilter === 'due' && due && !a.care.done) ||
          (careFilter === 'done' && a.care.done) ||
          (careFilter === 'not_due' && !due)) &&
        normalizeSearch(
          `${a.id} ${a.listing.id} ${a.listing.title} ${a.tenant.id} ${a.tenant.fullName} ${a.tenant.phone} ${a.tenant.email} ${a.landlord.id} ${a.landlord.fullName} ${a.landlord.phone}`,
        ).includes(normalizeSearch(query))
      );
    })
    .sort((a, b) =>
      sort === 'new'
        ? Date.parse(b.createdAt) - Date.parse(a.createdAt)
        : Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt),
    );

  const page = usePage(all, 10);

  function open(a: AdminAppointmentRecord, edit = false) {
    setDetailId(a.id);
    setEditing(edit);
    setNote('');
    setResult(a.care.outcome);
    setAssignee(a.care.assignee || (edit && session?.name ? session.name : ''));
    setDone(a.care.done);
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

  const staffOptions = [
    '',
    ...new Set([
      ...(session?.name ? [session.name] : []),
      ...admins.map((a) => a.fullName),
      ...(detail?.care.assignee ? [detail.care.assignee] : []),
    ]),
  ];

  const renderPerson = (u: { id: string; fullName: string; phone: string }) => (
    <Link href={`/admin/users/${u.id}`} className="block hover:underline">
      <span className="font-medium text-navy">{u.fullName}</span>
      <p className="mt-0.5 text-xs text-muted">{u.phone || u.id.slice(0, 8)}</p>
    </Link>
  );

  return (
    <div className="space-y-4">
      <OperationHeader
        title="Danh sách lịch hẹn"
        description="Theo dõi lịch xem phòng thực tế trên hệ thống, kết quả thuê và hoạt động chăm sóc khách hàng."
        onRefresh={() => void loadData()}
        refreshing={loading}
      />

      {loadError && <Alert tone="error">{loadError}</Alert>}

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
        <p>Ba chỉ số đầu tính theo ngày tạo lịch hẹn thực tế trên hệ thống.</p>
        <label className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-start">
          <span className="shrink-0">Thời gian thống kê</span>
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
          value={metrics.filter((a) => a.care.outcome === 'success').length}
          icon={CheckCircle}
          note="Khách đã thuê phòng"
        />
        <StatCard
          label="Chưa thành công"
          value={metrics.filter((a) => a.care.outcome === 'unsuccessful').length}
          icon={XCircle}
          note="Khách không thuê phòng"
        />
        <StatCard
          label="Cần chăm sóc"
          value={appointments.filter((a) => isDue(a) && !a.care.done).length}
          icon={Headphones}
          note="Đã đến hạn D+5, chưa hoàn tất"
        />
      </div>

      <Panel
        title="Danh sách cần chăm sóc"
        description="Khách thuê đến hạn liên hệ hỏi thăm sau 5 ngày kể từ buổi xem phòng đã diễn ra."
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
        footer="Chỉ tự động đưa vào danh sách đến hạn đối với các lịch đã hoàn thành hoặc lịch đã xác nhận có giờ xem cách hiện tại từ 5 ngày trở lên."
      >
        <DataTable
          rows={queue.rows}
          rowKey={(a) => a.id}
          emptyTitle="Hiện chưa có lịch hẹn nào đến hạn chăm sóc D+5"
          columns={[
            { key: 'tenant', label: 'Khách thuê', render: (a) => renderPerson(a.tenant) },
            {
              key: 'listing',
              label: 'Phòng đã xem',
              render: (a) => (
                <div className="max-w-60">
                  <Link
                    href={`/rooms/${a.listing.id}`}
                    className="block truncate font-medium text-navy hover:underline"
                  >
                    {a.listing.title}
                  </Link>
                  <p className="truncate text-xs text-muted">
                    {a.listing.locationLabel || a.listing.id.slice(0, 8)}
                  </p>
                </div>
              ),
            },
            {
              key: 'date',
              label: 'Ngày xem',
              render: (a) => adminDate(getOccurredAt(a, snapshot), true),
            },
            {
              key: 'due',
              label: 'Hạn chăm sóc',
              render: (a) => adminDate(dueDate(getOccurredAt(a, snapshot))),
            },
            {
              key: 'state',
              label: 'Trạng thái',
              render: (a) => (
                <Badge tone={a.care.done ? 'success' : 'danger'}>
                  {a.care.done ? 'Đã hoàn tất' : 'Đến hạn / quá hạn'}
                </Badge>
              ),
            },
            {
              key: 'staff',
              label: 'Phụ trách',
              render: (a) => a.care.assignee || <span className="text-muted">Chưa phân công</span>,
            },
            {
              key: 'action',
              label: 'Thao tác',
              render: (a) => (
                <button
                  type="button"
                  className="admin-link whitespace-nowrap"
                  onClick={() => open(a, true)}
                >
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
        description="Tra cứu toàn bộ lịch hẹn xem phòng giữa người thuê và chủ nhà trên Dwell."
        action={
          <span className="text-xs text-muted">
            {loading ? 'Đang tải…' : `${appointments.length} lịch hẹn`}
          </span>
        }
        footer="Lịch do người thuê và chủ nhà chủ động tạo và xác nhận trong hội thoại. Quản trị viên tra cứu và ghi nhận kết quả chăm sóc hậu kiểm."
      >
        <div className="flex flex-wrap gap-2 border-b border-border p-4">
          <SearchBox
            value={query}
            onChange={(v) => {
              setQuery(v);
              page.setPage(1);
            }}
            placeholder="Tìm mã lịch hẹn, tên phòng, người thuê, SĐT hoặc chủ nhà..."
          />
          <FilterSelect
            label="Trạng thái lịch hẹn"
            value={status}
            onChange={(v) => {
              setStatus(v);
              page.setPage(1);
            }}
            options={STATUS_LABELS}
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
          <button type="button" className="admin-link" onClick={reset}>
            Xóa bộ lọc
          </button>
        </div>

        <DataTable
          rows={page.rows}
          rowKey={(a) => a.id}
          minWidth="min-w-[1050px]"
          emptyTitle={
            loading
              ? 'Đang tải danh sách lịch hẹn từ hệ thống…'
              : 'Không tìm thấy lịch hẹn xem phòng nào phù hợp'
          }
          columns={[
            {
              key: 'id',
              label: 'Lịch hẹn',
              render: (a) => (
                <>
                  <span className="font-mono text-xs">{a.id.slice(0, 8)}…</span>
                  <p className="mt-1 text-xs text-muted">Tạo {adminDate(a.createdAt)}</p>
                </>
              ),
            },
            {
              key: 'listing',
              label: 'Tin đăng',
              render: (a) => (
                <Link href={`/admin/moderation/${a.listing.id}`} className="block max-w-60">
                  <p className="truncate font-medium text-navy hover:underline">
                    {a.listing.title}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {a.listing.basePriceMonthly === null || a.listing.basePriceMonthly > 0
                      ? `${formatListingPrice(a.listing)}/tháng`
                      : a.listing.id.slice(0, 8)}
                    {a.listing.locationLabel ? ` · ${a.listing.locationLabel}` : ''}
                  </p>
                </Link>
              ),
            },
            { key: 'tenant', label: 'Người thuê', render: (a) => renderPerson(a.tenant) },
            { key: 'owner', label: 'Chủ nhà', render: (a) => renderPerson(a.landlord) },
            {
              key: 'time',
              label: 'Thời gian hẹn',
              render: (a) => {
                const occurred = getOccurredAt(a, snapshot);
                return (
                  <>
                    {adminDate(a.scheduledAt, true)}
                    <p className="mt-1 text-xs text-muted">
                      {occurred
                        ? 'Đã diễn ra / hoàn thành'
                        : a.status === 'RESCHEDULE_PROPOSED'
                          ? `Đề xuất bởi ${a.proposedBy.fullName}`
                          : a.status === 'CONFIRMED'
                            ? 'Sắp diễn ra'
                            : 'Theo đề xuất'}
                    </p>
                  </>
                );
              },
            },
            {
              key: 'state',
              label: 'Trạng thái',
              render: (a) => <RealAppointmentBadge status={a.status} />,
            },
            {
              key: 'outcome',
              label: 'Kết quả',
              render: (a) => <StateBadge value={a.care.outcome} labels={OUTCOMES} />,
            },
            {
              key: 'action',
              label: 'Thao tác',
              render: (a) => (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    className="admin-link whitespace-nowrap"
                    onClick={() => open(a, false)}
                  >
                    Chi tiết
                  </button>
                  <button
                    type="button"
                    className="admin-link whitespace-nowrap"
                    onClick={() => open(a, true)}
                  >
                    Chăm sóc
                  </button>
                </div>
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
          title={`${editing ? 'Chăm sóc khách hàng' : 'Chi tiết lịch hẹn'} · ${detail.id.slice(0, 8)}`}
          onClose={() => setDetailId(null)}
        >
          <DetailRows
            rows={[
              [
                'Mã lịch hẹn',
                <span key="id" className="font-mono text-xs">
                  {detail.id}
                </span>,
              ],
              [
                'Tin đăng',
                <Link
                  key="listing"
                  href={`/rooms/${detail.listing.id}`}
                  className="text-navy underline underline-offset-4"
                >
                  {detail.listing.title}
                </Link>,
              ],
              [
                'Người thuê',
                `${detail.tenant.fullName} · ${detail.tenant.phone} · ${detail.tenant.email}`,
              ],
              [
                'Chủ nhà',
                `${detail.landlord.fullName} · ${detail.landlord.phone} · ${detail.landlord.email}`,
              ],
              ['Người đề xuất gần nhất', detail.proposedBy.fullName],
              ['Giờ hẹn xem phòng', adminDate(detail.scheduledAt, true)],
              ['Ghi chú lịch hẹn', detail.note || 'Không có ghi chú'],
              ['Trạng thái lịch hẹn', <RealAppointmentBadge key="state" status={detail.status} />],
              [
                'Buổi xem thực tế',
                getOccurredAt(detail, snapshot)
                  ? adminDate(getOccurredAt(detail, snapshot), true)
                  : 'Chưa diễn ra / chưa xác nhận hoàn thành',
              ],
              [
                'Hạn chăm sóc (D+5)',
                dueDate(getOccurredAt(detail, snapshot))
                  ? adminDate(dueDate(getOccurredAt(detail, snapshot)))
                  : 'Chưa đủ điều kiện',
              ],
              ['Kết quả thuê', OUTCOMES[detail.care.outcome]],
              ['Nhân sự phụ trách', detail.care.assignee || 'Chưa phân công'],
            ]}
          />

          {!editing ? (
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                className="admin-button admin-button-primary"
                onClick={() => setEditing(true)}
              >
                Ghi nhận chăm sóc / kết quả thuê
              </button>
            </div>
          ) : (
            <form
              className="mt-5 space-y-4 border-t border-border pt-4"
              onSubmit={async (e) => {
                e.preventDefault();
                if (saving) return;
                if (note.trim().length < 10) {
                  setError('Ghi nội dung trao đổi ít nhất 10 ký tự.');
                  return;
                }
                setSaving(true);
                setError('');
                try {
                  const response = await accessRequest<AdminAppointmentRecord>(
                    `/admin/appointments/${detail.id}/care`,
                    'PATCH',
                    {
                      outcome: result,
                      assignee,
                      done,
                      note: note.trim(),
                    },
                    { resource: 'communications' },
                  );
                  if (response.data) {
                    setAppointments((current) =>
                      current.map((item) => (item.id === detail.id ? response.data! : item)),
                    );
                  }
                  setEditing(false);
                  setNote('');
                  notify({
                    id: `care-${detail.id}`,
                    tone: 'success',
                    message: 'Đã lưu kết quả chăm sóc.',
                  });
                } catch (cause) {
                  setError(
                    cause instanceof Error ? cause.message : 'Không lưu được thông tin chăm sóc.',
                  );
                } finally {
                  setSaving(false);
                }
              }}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm">
                  Kết quả thuê
                  <select
                    className="admin-input mt-2"
                    value={result}
                    onChange={(e) => setResult(e.target.value as CareOutcome)}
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
                    {staffOptions.map((s) => (
                      <option key={s} value={s}>
                        {s || 'Chưa phân công'}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="block text-sm">
                Nội dung trao đổi chăm sóc *
                <textarea
                  className="admin-input mt-2"
                  rows={3}
                  maxLength={2000}
                  placeholder="Ghi lại kết quả liên hệ với khách thuê hoặc chủ nhà (tối thiểu 10 ký tự)..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={done} onChange={(e) => setDone(e.target.checked)} />
                Hoàn tất công việc chăm sóc cho lịch hẹn này
              </label>
              {error && <Alert tone="error">{error}</Alert>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  className="admin-button"
                  disabled={saving}
                  onClick={() => setEditing(false)}
                >
                  Hủy
                </button>
                <button className="admin-button admin-button-primary" disabled={saving}>
                  {saving ? 'Đang lưu…' : 'Lưu kết quả chăm sóc'}
                </button>
              </div>
            </form>
          )}

          <h3 className="mt-6 border-t border-border pt-4 font-medium">Lịch sử chăm sóc</h3>
          <EventList events={detail.careEvents} />
        </AdminDialog>
      )}
    </div>
  );
}
