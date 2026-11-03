'use client';
import Link from 'next/link';
import { useState } from 'react';
import { AlertTriangle, CircleCheck, Clock3, Receipt, RotateCcw } from '@/components/ui/icons';
import { Alert } from '@/components/ui/Alert';
import { useToast } from '@/components/providers/ToastProvider';
import { useAdmin } from './AdminProvider';
import { useOperations } from './OperationsProvider';
import {
  AdminDialog,
  Badge,
  DataTable,
  DetailRows,
  Panel,
  Pagination,
  StatCard,
  usePage,
  type AdminColumn,
} from './AdminUI';
import { EventList, FilterSelect, OperationHeader, SearchBox, StateBadge } from './OperationsUI';
import { ACTIVATION_STATES, ISSUANCE_STATES, PAYMENT_STATES, inPeriod } from '../operations-config';
import { adminDate, adminMoney, normalizeSearch } from '../config';
import type { InvoiceRequest, ServiceOrder } from '../operations-types';
type FinancialRecord = ServiceOrder | InvoiceRequest;
function isOrder(r: FinancialRecord): r is ServiceOrder {
  return 'paymentId' in r;
}
export function FinancialRecords({ mode }: { mode: 'payments' | 'invoices' }) {
  const { orders, invoices, packages, handleRecord, events } = useOperations();
  const { users, snapshot } = useAdmin();
  const { notify } = useToast();
  const invoiceMode = mode === 'invoices';
  const records: FinancialRecord[] = invoiceMode ? invoices : orders;
  const [query, setQuery] = useState(''),
    [period, setPeriod] = useState('all'),
    [state, setState] = useState('all'),
    [secondary, setSecondary] = useState('all'),
    [buyer, setBuyer] = useState('all'),
    [payment, setPayment] = useState('all'),
    [source, setSource] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null),
    [note, setNote] = useState(''),
    [handling, setHandling] = useState('Chờ xử lý'),
    [error, setError] = useState('');
  const selected = records.find((r) => r.id === selectedId);
  const linkedOrder = (r: FinancialRecord) =>
    isOrder(r) ? r : orders.find((o) => o.id === r.orderId)!;
  const full = records.filter((r) => {
    const order = linkedOrder(r);
    const user = users.find((u) => u.id === r.userId);
    const primaryValue = isOrder(r) ? r.payment : r.issuance;
    const secondaryValue = isOrder(r) ? r.activation : r.correction;
    return (
      normalizeSearch(
        `${r.id} ${order.id} ${order.paymentId} ${r.userId} ${user?.fullName}`,
      ).includes(normalizeSearch(query)) &&
      (period === 'all' || inPeriod(r.createdAt, snapshot, Number(period))) &&
      (state === 'all' || primaryValue === state) &&
      (secondary === 'all' || secondaryValue === secondary) &&
      (buyer === 'all' || (isOrder(r) ? r.packageId === buyer : r.buyer === buyer)) &&
      (payment === 'all' || (isOrder(r) ? r.method === payment : order.payment === payment)) &&
      (source === 'all' || (!isOrder(r) && r.provider === source))
    );
  });
  const page = usePage(full, 10);
  const attention = records.filter((r) => Boolean(r.issue));
  const name = (r: FinancialRecord) => (
    <Link href={`/admin/users/${r.userId}`}>
      {users.find((u) => u.id === r.userId)?.fullName}
      <p className="mt-1 text-xs text-muted">
        {r.userId}
        {!isOrder(r) ? ` · ${r.buyer === 'business' ? 'Doanh nghiệp' : 'Cá nhân'}` : ''}
      </p>
    </Link>
  );
  function open(r: FinancialRecord) {
    setSelectedId(r.id);
    setNote('');
    setHandling(r.handling);
    setError('');
  }
  const action = (r: FinancialRecord) => (
    <button className="admin-link whitespace-nowrap" onClick={() => open(r)}>
      Xem chi tiết
    </button>
  );
  const columns: AdminColumn<FinancialRecord>[] = [
    {
      key: 'id',
      label: invoiceMode ? 'Mã yêu cầu' : 'Đơn hàng',
      render: (r) => (
        <>
          <p className="whitespace-nowrap font-medium">{r.id}</p>
          <p className="mt-1 text-xs text-muted">{adminDate(r.createdAt, true)}</p>
        </>
      ),
    },
    ...(invoiceMode
      ? [
          {
            key: 'order',
            label: 'Đơn hàng',
            render: (r: FinancialRecord) => <span className="text-xs">{linkedOrder(r).id}</span>,
          },
        ]
      : []),
    { key: 'buyer', label: 'Người mua', render: name },
    ...(!invoiceMode
      ? [
          {
            key: 'package',
            label: 'Gói dịch vụ',
            render: (r: FinancialRecord) => (
              <span className="block max-w-52">
                {linkedOrder(r).packageName}
                <p className="mt-1 text-xs text-muted">{linkedOrder(r).packageId}</p>
              </span>
            ),
          },
        ]
      : []),
    {
      key: 'amount',
      label: 'Số tiền',
      render: (r) => (
        <strong className="whitespace-nowrap font-medium">{adminMoney(r.amount)}</strong>
      ),
    },
    {
      key: 'expected',
      label: invoiceMode ? 'Dự kiến phát hành' : 'Phương thức',
      render: (r) =>
        isOrder(r) ? (
          <span className="text-xs text-muted">{r.method}</span>
        ) : (
          <>
            <p className="text-xs">
              {r.expectedAt ? adminDate(r.expectedAt, true) : 'Chưa xác định'}
            </p>
            <p className="mt-1 text-xs text-muted">
              {r.expectedAt ? 'Theo hồ sơ mẫu' : 'Chưa có mốc thanh toán xác minh'}
            </p>
          </>
        ),
    },
    {
      key: 'state',
      label: invoiceMode ? 'Phát hành' : 'Thanh toán',
      render: (r) => (
        <StateBadge
          value={isOrder(r) ? r.payment : r.issuance}
          labels={isOrder(r) ? PAYMENT_STATES : ISSUANCE_STATES}
        />
      ),
    },
    {
      key: 'secondary',
      label: invoiceMode ? 'Điều chỉnh' : 'Kích hoạt',
      render: (r) => (
        <StateBadge
          value={isOrder(r) ? r.activation : r.correction}
          labels={
            isOrder(r)
              ? ACTIVATION_STATES
              : { none: 'Không có yêu cầu', pending: 'Chờ xử lý', processing: 'Đang xử lý' }
          }
        />
      ),
    },
    { key: 'action', label: 'Thao tác', render: action },
  ];
  const queueColumns: AdminColumn<FinancialRecord>[] = [
    columns[0],
    ...(invoiceMode ? [columns[1]] : []),
    { key: 'buyer', label: 'Người mua', render: name },
    ...(!invoiceMode
      ? [{ key: 'amount', label: 'Số tiền', render: (r: FinancialRecord) => adminMoney(r.amount) }]
      : []),
    {
      key: 'issue',
      label: 'Loại vấn đề',
      render: (r) => <p className="max-w-48 text-xs leading-5 text-warning">{r.issue}</p>,
    },
    {
      key: 'time',
      label: 'Phát hiện',
      render: (r) => <span className="text-xs text-muted">{adminDate(r.createdAt, true)}</span>,
    },
    ...(invoiceMode
      ? [
          {
            key: 'priority',
            label: 'Ưu tiên',
            render: (r: FinancialRecord) =>
              !isOrder(r) && (
                <StateBadge
                  value={r.priority}
                  labels={{ low: 'Thấp', normal: 'Trung bình', high: 'Cao' }}
                />
              ),
          },
        ]
      : []),
    {
      key: 'handling',
      label: 'Trạng thái xử lý',
      render: (r) => (
        <Badge
          tone={
            r.handling === 'Đã ghi nhận xử lý'
              ? 'success'
              : r.handling === 'Đang xử lý'
                ? 'info'
                : 'warning'
          }
        >
          {r.handling}
        </Badge>
      ),
    },
    { key: 'action', label: 'Thao tác', render: action },
  ];
  function reset() {
    setQuery('');
    setPeriod('all');
    setState('all');
    setSecondary('all');
    setBuyer('all');
    setPayment('all');
    setSource('all');
    page.setPage(1);
  }
  const waiting = invoiceMode
    ? invoices.filter((i) => ['scheduled', 'sending', 'waiting', 'unissued'].includes(i.issuance))
        .length
    : orders.filter((o) => ['pending', 'verifying'].includes(o.payment)).length;
  return (
    <div className="space-y-4">
      <OperationHeader
        title={invoiceMode ? 'Xuất hóa đơn' : 'Thanh toán'}
        description={
          invoiceMode
            ? 'Theo dõi phát hành hóa đơn điện tử, xử lý lỗi và yêu cầu điều chỉnh.'
            : 'Quản lý đơn hàng, giao dịch và đối soát thanh toán dịch vụ DWELL.'
        }
        action={invoiceMode ? <Badge>Chưa kết nối hệ thống hóa đơn điện tử</Badge> : undefined}
      />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label={invoiceMode ? 'Tổng yêu cầu hóa đơn' : 'Tổng đơn hàng'}
          value={records.length}
          icon={Receipt}
          note="Bao gồm mọi trạng thái"
        />
        <StatCard
          label={invoiceMode ? 'Chờ phát hành' : 'Đã thanh toán'}
          value={invoiceMode ? waiting : orders.filter((o) => o.payment === 'paid').length}
          icon={invoiceMode ? Clock3 : CircleCheck}
          note={invoiceMode ? 'Chờ lịch hoặc đang chờ xử lý' : 'Giao dịch đã xác minh hợp lệ'}
        />
        <StatCard
          label={invoiceMode ? 'Đã phát hành' : 'Chờ thanh toán'}
          value={invoiceMode ? invoices.filter((i) => i.issuance === 'issued').length : waiting}
          icon={invoiceMode ? CircleCheck : Clock3}
          note={invoiceMode ? 'Có xác nhận trong dữ liệu mẫu' : 'Gồm đơn chờ và đang xác minh'}
        />
        <StatCard
          label="Cần xử lý"
          value={attention.length}
          icon={AlertTriangle}
          note="Mỗi hồ sơ được tính một lần"
        />
      </div>
      <Panel
        title={invoiceMode ? 'Hóa đơn cần xử lý' : 'Giao dịch cần xử lý'}
        description="Các hồ sơ cần kiểm tra và theo dõi nội bộ."
        action={
          <Badge tone="danger">
            {attention.length} {invoiceMode ? 'yêu cầu' : 'đơn'}
          </Badge>
        }
        footer={
          invoiceMode
            ? 'Trạng thái phát hành giữ nguyên khi mở chi tiết hoặc cập nhật xử lý nội bộ.'
            : 'Trạng thái thanh toán chỉ thay đổi sau xác minh giao dịch tại Backend.'
        }
      >
        <DataTable
          rows={attention}
          columns={queueColumns}
          rowKey={(r) => r.id}
          minWidth={invoiceMode ? 'min-w-[1250px]' : 'min-w-[1000px]'}
        />
      </Panel>
      <Panel
        title={invoiceMode ? 'Danh sách hóa đơn' : 'Danh sách thanh toán'}
        description="Theo dõi toàn bộ hồ sơ và trạng thái giao dịch của người dùng DWELL."
        action={
          <span className="text-xs text-muted">
            {records.length} {invoiceMode ? 'yêu cầu' : 'đơn hàng'}
          </span>
        }
        footer={
          invoiceMode
            ? 'Thanh toán đã xác minh không đồng nghĩa hóa đơn đã phát hành. Trang mẫu không gửi yêu cầu phát hành đến nhà cung cấp.'
            : 'Giao dịch do người dùng khởi tạo. Không xác nhận thanh toán hay cấp lượt tại đây.'
        }
      >
        <div className="flex flex-wrap gap-2 border-b border-border p-4">
          <SearchBox
            value={query}
            onChange={(v) => {
              setQuery(v);
              page.setPage(1);
            }}
            placeholder={
              invoiceMode
                ? 'Tìm Invoice Request ID, Order ID, User ID...'
                : 'Tìm Order ID, Payment ID, User ID hoặc người mua...'
            }
          />
          <FilterSelect
            label="Khoảng thời gian"
            all="Tất cả thời gian"
            value={period}
            onChange={(v) => {
              setPeriod(v);
              page.setPage(1);
            }}
            options={{ 7: '7 ngày gần đây', 30: '30 ngày gần đây', 90: '90 ngày gần đây' }}
          />
          <FilterSelect
            label={invoiceMode ? 'Lọc phát hành' : 'Lọc thanh toán'}
            all={invoiceMode ? 'Tất cả phát hành' : 'Tất cả thanh toán'}
            value={state}
            onChange={(v) => {
              setState(v);
              page.setPage(1);
            }}
            options={invoiceMode ? ISSUANCE_STATES : PAYMENT_STATES}
          />
          <FilterSelect
            label={invoiceMode ? 'Lọc điều chỉnh' : 'Lọc kích hoạt'}
            all={invoiceMode ? 'Tất cả điều chỉnh' : 'Tất cả kích hoạt'}
            value={secondary}
            onChange={(v) => {
              setSecondary(v);
              page.setPage(1);
            }}
            options={
              invoiceMode
                ? { none: 'Không có yêu cầu', pending: 'Chờ xử lý', processing: 'Đang xử lý' }
                : ACTIVATION_STATES
            }
          />
          <FilterSelect
            label={invoiceMode ? 'Loại người mua' : 'Gói dịch vụ thanh toán'}
            all={invoiceMode ? 'Tất cả người mua' : 'Tất cả gói dịch vụ'}
            value={buyer}
            onChange={(v) => {
              setBuyer(v);
              page.setPage(1);
            }}
            options={
              invoiceMode
                ? { individual: 'Cá nhân', business: 'Doanh nghiệp' }
                : Object.fromEntries(packages.map((p) => [p.id, p.name]))
            }
          />
          <FilterSelect
            label={invoiceMode ? 'Thanh toán của đơn hàng' : 'Phương thức thanh toán'}
            all={invoiceMode ? 'Tất cả thanh toán' : 'Tất cả phương thức'}
            value={payment}
            onChange={(v) => {
              setPayment(v);
              page.setPage(1);
            }}
            options={invoiceMode ? PAYMENT_STATES : { 'Chuyển khoản QR': 'Chuyển khoản QR' }}
          />
          {invoiceMode && (
            <FilterSelect
              label="Nguồn phát hành"
              all="Tất cả nguồn phát hành"
              value={source}
              onChange={(v) => {
                setSource(v);
                page.setPage(1);
              }}
              options={{ system: 'Hệ thống', manual: 'Yêu cầu người mua' }}
            />
          )}
          <button className="admin-link" onClick={reset}>
            <RotateCcw size={13} /> Xóa bộ lọc
          </button>
        </div>
        <DataTable
          rows={page.rows}
          columns={columns}
          rowKey={(r) => r.id}
          minWidth="min-w-[1150px]"
        />
        <Pagination {...page} onChange={page.setPage} noun={invoiceMode ? 'yêu cầu' : 'đơn hàng'} />
      </Panel>
      {selected && (
        <AdminDialog
          open
          wide
          title={`${invoiceMode ? 'Yêu cầu hóa đơn' : 'Đơn hàng'} · ${selected.id}`}
          onClose={() => setSelectedId(null)}
        >
          <DetailRows
            rows={[
              ['Người mua', users.find((u) => u.id === selected.userId)?.fullName],
              ['User ID', selected.userId],
              ['Đơn hàng', linkedOrder(selected).id],
              ['Mã giao dịch', linkedOrder(selected).paymentId],
              ['Gói dịch vụ tại thời điểm mua', linkedOrder(selected).packageName],
              ['Số tiền đơn hàng', adminMoney(selected.amount)],
              [
                'Tiền nhận theo hồ sơ',
                linkedOrder(selected).received === null
                  ? 'Chưa xác minh'
                  : adminMoney(linkedOrder(selected).received!),
              ],
              [
                'Trạng thái thanh toán',
                <StateBadge
                  key="payment"
                  value={linkedOrder(selected).payment}
                  labels={PAYMENT_STATES}
                />,
              ],
              [
                'Kích hoạt',
                <StateBadge
                  key="activation"
                  value={linkedOrder(selected).activation}
                  labels={ACTIVATION_STATES}
                />,
              ],
              ...(!isOrder(selected)
                ? ([
                    ['Loại người mua', selected.buyer === 'business' ? 'Doanh nghiệp' : 'Cá nhân'],
                    ['Phát hành', ISSUANCE_STATES[selected.issuance]],
                    [
                      'Mốc phát hành',
                      selected.issuedAt ? adminDate(selected.issuedAt, true) : 'Chưa phát hành',
                    ],
                    ['Kết nối nhà cung cấp', 'Chưa kết nối · hồ sơ mẫu'],
                  ] as [string, string][])
                : []),
              ['Vấn đề', selected.issue ?? 'Không có vấn đề ghi nhận'],
            ]}
          />
          <div className="my-4 flex flex-wrap gap-3 text-sm">
            {isOrder(selected) ? (
              <Link href="/admin/invoices" className="admin-link">
                Tra cứu hóa đơn →
              </Link>
            ) : (
              <Link href="/admin/payments" className="admin-link">
                Tra cứu thanh toán →
              </Link>
            )}
            <Link className="admin-link" href="/admin/services">
              Tra cứu gói dịch vụ →
            </Link>
          </div>
          {selected.issue && (
            <form
              className="space-y-4 rounded-lg border border-border p-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (note.trim().length < 10) {
                  setError('Nhập ghi chú xử lý ít nhất 10 ký tự.');
                  return;
                }
                handleRecord(selected.id, handling, note);
                setNote('');
                setError('');
                notify({ message: 'Đã lưu xử lý nội bộ. Trạng thái giao dịch giữ nguyên.' });
              }}
            >
              <h3 className="font-medium">Theo dõi xử lý nội bộ</h3>
              <Alert>
                Cập nhật này không xác minh tiền, kích hoạt quyền lợi hay phát hành hóa đơn.
              </Alert>
              <label className="block text-sm">
                Trạng thái xử lý
                <select
                  className="admin-input mt-2"
                  value={handling}
                  onChange={(e) => setHandling(e.target.value)}
                >
                  {Array.from(
                    new Set([
                      selected.handling,
                      'Chờ xử lý',
                      'Đang xử lý',
                      'Chờ thông tin bổ sung',
                      'Chuyển xử lý chuyên trách',
                      'Đã ghi nhận xử lý',
                    ]),
                  ).map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                Ghi chú *
                <textarea
                  className="admin-input mt-2"
                  rows={3}
                  maxLength={2000}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
              {error && <Alert tone="error">{error}</Alert>}
              <button className="admin-button admin-button-primary">Lưu xử lý nội bộ</button>
            </form>
          )}
          <h3 className="mt-5 font-medium">Lịch sử hồ sơ</h3>
          <EventList events={events.filter((e) => e.recordId === selected.id)} />
          <p className="border-t border-border pt-3 text-xs text-muted">
            Tiếp nhận hồ sơ mẫu · {adminDate(selected.createdAt, true)}. Chưa có dữ liệu webhook nhà
            cung cấp.
          </p>
        </AdminDialog>
      )}
    </div>
  );
}
