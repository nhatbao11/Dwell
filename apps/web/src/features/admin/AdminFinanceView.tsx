'use client';
import Link from 'next/link';
import { useState } from 'react';
import { CircleDollarSign, Download, ShoppingBag, Users, Wallet } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { useAdmin } from './components/AdminProvider';
import { useOperations } from './components/OperationsProvider';
import { DataTable, Panel, Pagination, StatCard, usePage } from './components/AdminUI';
import {
  handleTabKey,
  Bars,
  FilterSelect,
  OperationHeader,
  StateBadge,
} from './components/OperationsUI';
import { adminDate, adminMoney } from './config';
import { exportCsv, PAYMENT_STATES, PACKAGE_STATES } from './operations-config';
const tabs = ['Tổng quan', 'Phân tích doanh số', 'Khách hàng & Chuyển đổi', 'Báo cáo & Đối soát'];
const timeRanges = {
  today: 'Hôm nay',
  yesterday: 'Hôm qua',
  '7': '7 ngày gần đây',
  '30': '30 ngày gần đây',
  month: 'Tháng này',
  lastMonth: 'Tháng trước',
  year: 'Năm nay',
  custom: 'Tùy chỉnh',
};
export function AdminFinanceView() {
  const { orders, packages, subscriptions, invoices } = useOperations();
  const { users, snapshot } = useAdmin();
  const [tab, setTab] = useState(0),
    [period, setPeriod] = useState('30'),
    [from, setFrom] = useState('2026-10-05'),
    [to, setTo] = useState('2026-11-03'),
    [pkg, setPkg] = useState('all'),
    [state, setState] = useState('all'),
    [recon, setRecon] = useState('all'),
    [sort, setSort] = useState('gross');
  const today = snapshot.slice(0, 10);
  const day = 86400000;
  let end = Date.parse(today + 'T23:59:59.999+07:00'),
    start = end - 30 * day + 1;
  if (period === 'today') start = end - day + 1;
  if (period === 'yesterday') {
    end -= day;
    start = end - day + 1;
  }
  if (period === '7') start = end - 7 * day + 1;
  if (period === 'month') start = Date.parse(today.slice(0, 7) + '-01T00:00:00+07:00');
  if (period === 'lastMonth') {
    end = Date.parse(today.slice(0, 7) + '-01T00:00:00+07:00') - 1;
    start = Date.parse(
      new Date(end + 7 * 3600000).toISOString().slice(0, 7) + '-01T00:00:00+07:00',
    );
  }
  if (period === 'year') start = Date.parse(today.slice(0, 4) + '-01-01T00:00:00+07:00');
  if (period === 'custom') {
    start = Date.parse(from + 'T00:00:00+07:00');
    end = Date.parse(to + 'T23:59:59.999+07:00');
  }
  const valid =
    Number.isFinite(start) && Number.isFinite(end) && start <= end && end - start <= 366 * day;
  const endObserved = Math.min(end, Date.parse(snapshot));
  const within = (value: string | null, a = start, b = endObserved) =>
    Boolean(value && valid && Date.parse(value) >= a && Date.parse(value) <= b);
  const selectedPackages = packages.filter(
    (p) => (pkg === 'all' || p.id === pkg) && (state === 'all' || p.status === state),
  );
  const packageIds = new Set(selectedPackages.map((p) => p.id));
  const current = orders.filter((o) => within(o.createdAt) && packageIds.has(o.packageId));
  const paid = orders.filter(
    (o) => o.payment === 'paid' && within(o.paidAt) && packageIds.has(o.packageId),
  );
  const gross = paid.reduce((sum, o) => sum + (o.received ?? 0), 0),
    refunds = paid.reduce((sum, o) => sum + o.refunded, 0),
    buyerIds = new Set(paid.map((o) => o.userId));
  const span = end - start + 1;
  const previous = orders
    .filter(
      (o) =>
        o.payment === 'paid' &&
        within(o.paidAt, start - span, start - 1) &&
        packageIds.has(o.packageId),
    )
    .reduce((sum, o) => sum + (o.received ?? 0), 0);
  const growth = previous
    ? `${(((gross - previous) / previous) * 100).toFixed(1)}% so với kỳ trước`
    : gross
      ? 'Kỳ trước chưa có tiền thu'
      : 'Chưa có tiền thu trong hai kỳ';
  const pkgRows = selectedPackages
    .map((p) => {
      const list = paid.filter((o) => o.packageId === p.id);
      const activeSubs = subscriptions.filter((s) => s.packageId === p.id && s.status === 'active');
      return {
        id: p.id,
        name: p.name,
        status: p.status,
        price: p.price,
        orders: list.length,
        buyers: new Set(list.map((o) => o.userId)).size,
        gross: list.reduce((sum, o) => sum + (o.received ?? 0), 0),
        granted: activeSubs.reduce((sum, s) => sum + s.benefits[0].quantity, 0),
        used: activeSubs.reduce((sum, s) => sum + s.benefits[0].quantity - s.remaining, 0),
      };
    })
    .sort((a, b) =>
      sort === 'name'
        ? a.name.localeCompare(b.name)
        : sort === 'orders'
          ? b.orders - a.orders
          : b.gross - a.gross,
    );
  const salesPage = usePage(pkgRows, 8);
  const reconRows = current.filter(
    (o) =>
      o.received !== null &&
      (recon === 'all' ||
        (recon === 'difference' && o.received !== o.amount) ||
        (recon === 'verified' && o.payment === 'paid') ||
        (recon === 'pending' && o.payment !== 'paid')),
  );
  const reportsPage = usePage(reconRows, 8);
  const newBuyers = [...buyerIds].filter(
    (id) =>
      !orders.some(
        (o) => o.userId === id && o.payment === 'paid' && o.paidAt && Date.parse(o.paidAt) < start,
      ),
  );
  const points = valid
    ? Array.from(
        { length: Math.max(1, Math.min(31, Math.ceil((end - start + 1) / day))) },
        (_, i) => {
          const count = Math.max(1, Math.min(31, Math.ceil((end - start + 1) / day)));
          const a = start + (i * (end - start + 1)) / count,
            b = start + ((i + 1) * (end - start + 1)) / count;
          return {
            label: adminDate(new Date(a).toISOString()),
            value: paid
              .filter((o) => Date.parse(o.paidAt!) >= a && Date.parse(o.paidAt!) < b)
              .reduce((sum, o) => sum + (o.received ?? 0), 0),
          };
        },
      )
    : [];
  const max = Math.max(1, ...points.map((p) => p.value));
  const poly = points
    .map(
      (p, i) => `${40 + (i * 660) / Math.max(1, points.length - 1)},${170 - (p.value / max) * 140}`,
    )
    .join(' ');
  function exportReport() {
    const rows: (string | number)[][] =
      tab === 1
        ? [
            ['Mã gói', 'Tên gói', 'Đơn đã trả', 'Người mua', 'Tiền thu xác minh'],
            ...pkgRows.map((p) => [p.id, p.name, p.orders, p.buyers, p.gross]),
          ]
        : tab === 2
          ? [
              ['User ID', 'Người mua', 'Nhóm', 'Đơn thanh toán', 'Tiền thu'],
              ...[...buyerIds].map((id) => [
                id,
                users.find((u) => u.id === id)?.fullName ?? '',
                newBuyers.includes(id) ? 'Mới' : 'Quay lại',
                paid.filter((o) => o.userId === id).length,
                paid.filter((o) => o.userId === id).reduce((sum, o) => sum + (o.received ?? 0), 0),
              ]),
            ]
          : tab === 3
            ? [
                ['Đơn hàng', 'Dự kiến', 'Đã nhận', 'Chênh lệch', 'Thanh toán'],
                ...reconRows.map((o) => [
                  o.id,
                  o.amount,
                  o.received ?? '',
                  (o.received ?? 0) - o.amount,
                  PAYMENT_STATES[o.payment],
                ]),
              ]
            : [['Ngày', 'Tiền thu xác minh'], ...points.map((p) => [p.label, p.value])];
    exportCsv(`dwell-tai-chinh-${tab}-${today}.csv`, rows);
  }
  return (
    <div className="space-y-5">
      <OperationHeader
        title="Tài chính"
        description="Theo dõi tiền thu dịch vụ, khách hàng và đối soát."
        action={
          <button className="admin-button" disabled={!valid} onClick={exportReport}>
            <Download size={15} />
            Xuất báo cáo CSV
          </button>
        }
      />
      <div
        role="tablist"
        aria-label="Báo cáo tài chính"
        className="flex gap-2 overflow-x-auto border-b border-border"
      >
        {tabs.map((label, i) => (
          <button
            key={label}
            role="tab"
            aria-selected={tab === i}
            tabIndex={tab === i ? 0 : -1}
            onKeyDown={(event) => handleTabKey(event, i, tabs.length, setTab)}
            aria-controls={`finance-panel-${i}`}
            id={`finance-tab-${i}`}
            onClick={() => setTab(i)}
            className={`shrink-0 border-b-2 px-3 py-3 text-sm ${tab === i ? 'border-gold font-semibold' : 'border-transparent text-muted'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Thời gian tài chính"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="admin-input sm:!w-auto"
        >
          {Object.entries(timeRanges).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        {period === 'custom' && (
          <>
            <label className="text-xs">
              Từ
              <input
                aria-label="Từ ngày"
                className="admin-input"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </label>
            <label className="text-xs">
              Đến
              <input
                aria-label="Đến ngày"
                className="admin-input"
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </label>
          </>
        )}
        <FilterSelect
          label="Gói dịch vụ báo cáo"
          value={pkg}
          onChange={setPkg}
          all="Tất cả gói dịch vụ"
          options={Object.fromEntries(packages.map((p) => [p.id, p.name]))}
        />
        <FilterSelect
          label="Trạng thái danh mục gói"
          value={state}
          onChange={setState}
          all="Tất cả trạng thái gói"
          options={PACKAGE_STATES}
        />
        <span className="text-xs text-muted">Cập nhật {adminDate(snapshot, true)}</span>
      </div>
      {!valid ? (
        <Alert tone="error">Chọn khoảng thời gian hợp lệ, tối đa 366 ngày.</Alert>
      ) : (
        <div
          role="tabpanel"
          id={`finance-panel-${tab}`}
          aria-labelledby={`finance-tab-${tab}`}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <StatCard
              label="Tiền thu xác minh (VND)"
              value={new Intl.NumberFormat('vi-VN').format(gross)}
              icon={CircleDollarSign}
              note={growth}
            />
            <StatCard label="Đơn đã thanh toán" value={paid.length} icon={ShoppingBag} />
            <StatCard label="Khách đã mua" value={buyerIds.size} icon={Users} />
            <StatCard
              label="Sau hoàn tiền (VND)"
              value={new Intl.NumberFormat('vi-VN').format(gross - refunds)}
              icon={Wallet}
              note={`Hoàn tiền: ${adminMoney(refunds)}`}
            />
          </div>
          {tab === 0 && (
            <>
              <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)]">
                <Panel
                  title="Xu hướng tiền thu"
                  description="Chỉ cộng giao dịch đã xác minh; lọc theo mốc thanh toán."
                >
                  <div className="p-5">
                    <svg
                      role="img"
                      aria-label="Biểu đồ tiền thu theo thời gian"
                      viewBox="0 0 740 210"
                      className="w-full"
                    >
                      <path d="M40 25V170H710" fill="none" stroke="#e1e6ed" />
                      <polyline points={poly} fill="none" stroke="#193158" strokeWidth="3" />
                      {points.map((p, i) => (
                        <circle
                          key={i}
                          cx={40 + (i * 660) / Math.max(1, points.length - 1)}
                          cy={170 - (p.value / max) * 140}
                          r="4"
                          fill="#fdcb27"
                        >
                          <title>{`${p.label}: ${adminMoney(p.value)}`}</title>
                        </circle>
                      ))}
                      <text x="40" y="200" fill="#596779" fontSize="12">
                        {points[0]?.label}
                      </text>
                      <text x="710" y="200" textAnchor="end" fill="#596779" fontSize="12">
                        {points.at(-1)?.label}
                      </text>
                    </svg>
                    <p className="text-xs text-muted">
                      Giá trị lớn nhất: {adminMoney(max === 1 ? 0 : max)}. Di chuột vào điểm để xem
                      chi tiết; CSV chứa toàn bộ các mốc.
                    </p>
                  </div>
                </Panel>
                <Panel title="Cơ cấu theo gói">
                  <Bars
                    rows={pkgRows
                      .filter((p) => p.gross > 0)
                      .map((p) => ({ label: p.name, value: p.gross }))}
                    format={adminMoney}
                  />
                  {!gross && (
                    <p className="p-5 text-sm text-muted">Chưa có tiền thu trong khoảng đã chọn.</p>
                  )}
                </Panel>
              </div>
              <Panel title="Cần theo dõi">
                <div className="grid gap-3 p-5 sm:grid-cols-3">
                  <Link className="admin-link" href="/admin/payments">
                    {current.filter((o) => o.issue).length} đơn cần xử lý →
                  </Link>
                  <Link className="admin-link" href="/admin/invoices">
                    {
                      invoices.filter(
                        (i) =>
                          within(i.createdAt) &&
                          packageIds.has(orders.find((o) => o.id === i.orderId)?.packageId ?? '') &&
                          i.issue,
                      ).length
                    }{' '}
                    hóa đơn cần xử lý →
                  </Link>
                  <Link className="admin-link" href="/admin/services">
                    Tra cứu quyền lợi đã cấp →
                  </Link>
                </div>
              </Panel>
            </>
          )}
          {tab === 1 && (
            <Panel
              title="Doanh số theo gói dịch vụ"
              description="Quyền lợi đã cấp / đã dùng là ảnh chụp các đăng ký đang hiệu lực, không phụ thuộc kỳ tiền thu."
              action={
                <select
                  aria-label="Sắp xếp doanh số"
                  className="admin-input !w-auto"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option value="gross">Tiền thu giảm dần</option>
                  <option value="orders">Số đơn giảm dần</option>
                  <option value="name">Tên gói A–Z</option>
                </select>
              }
            >
              <DataTable
                rows={salesPage.rows}
                rowKey={(p) => p.id}
                columns={[
                  {
                    key: 'name',
                    label: 'Gói dịch vụ',
                    render: (p) => (
                      <>
                        {p.name}
                        <p className="text-xs text-muted">{p.id}</p>
                      </>
                    ),
                  },
                  {
                    key: 'state',
                    label: 'Danh mục',
                    render: (p) => <StateBadge value={p.status} labels={PACKAGE_STATES} />,
                  },
                  { key: 'orders', label: 'Đơn trả tiền', render: (p) => p.orders },
                  { key: 'buyers', label: 'Người mua', render: (p) => p.buyers },
                  { key: 'gross', label: 'Tiền thu', render: (p) => adminMoney(p.gross) },
                  {
                    key: 'credits',
                    label: 'Lượt đã dùng / đã cấp',
                    render: (p) => `${p.used} / ${p.granted}`,
                  },
                ]}
              />
              <Pagination {...salesPage} onChange={salesPage.setPage} noun="gói" />
            </Panel>
          )}
          {tab === 2 && (
            <>
              <div className="grid gap-4 xl:grid-cols-2">
                <Panel title="Khách hàng đã mua">
                  <Bars
                    rows={[
                      { label: 'Khách mua lần đầu trong kỳ', value: newBuyers.length },
                      { label: 'Khách đã mua trước kỳ', value: buyerIds.size - newBuyers.length },
                    ]}
                  />
                  <p className="px-5 pb-5 text-xs text-muted">
                    Tính trên lịch sử giao dịch mẫu có sẵn. Mỗi User ID chỉ tính một lần.
                  </p>
                </Panel>
                <Panel title="Các bước thanh toán của đơn tạo trong kỳ">
                  <Bars
                    rows={[
                      { label: 'Đơn hàng đã tạo', value: current.length },
                      {
                        label: 'Có bản ghi nhận tiền',
                        value: current.filter((o) => o.received !== null).length,
                      },
                      {
                        label: 'Đã xác minh thanh toán',
                        value: current.filter((o) => o.payment === 'paid').length,
                      },
                      {
                        label: 'Đã kích hoạt gói',
                        value: current.filter((o) => o.activation === 'active').length,
                      },
                    ]}
                  />
                  <p className="px-5 pb-5 text-xs text-muted">
                    Chưa có dữ liệu lượt xem gói hoặc phiên mua. Tỷ lệ trả tiền / đơn tạo:{' '}
                    {current.length
                      ? (
                          (current.filter((o) => o.payment === 'paid').length / current.length) *
                          100
                        ).toFixed(1)
                      : '0'}
                    %.
                  </p>
                </Panel>
              </div>
              <Panel title="Khách hàng trong kỳ">
                <DataTable
                  rows={[...buyerIds]}
                  rowKey={(id) => id}
                  columns={[
                    {
                      key: 'name',
                      label: 'Khách hàng',
                      render: (id) => (
                        <Link href={`/admin/users/${id}`}>
                          {users.find((u) => u.id === id)?.fullName}
                          <p className="text-xs text-muted">{id}</p>
                        </Link>
                      ),
                    },
                    {
                      key: 'group',
                      label: 'Nhóm',
                      render: (id) => (newBuyers.includes(id) ? 'Mua lần đầu' : 'Quay lại'),
                    },
                    {
                      key: 'orders',
                      label: 'Đơn đã thanh toán',
                      render: (id) => paid.filter((o) => o.userId === id).length,
                    },
                    {
                      key: 'amount',
                      label: 'Tiền thu',
                      render: (id) =>
                        adminMoney(
                          paid
                            .filter((o) => o.userId === id)
                            .reduce((sum, o) => sum + (o.received ?? 0), 0),
                        ),
                    },
                  ]}
                />
              </Panel>
            </>
          )}
          {tab === 3 && (
            <Panel
              title="Báo cáo & Đối soát"
              description="Đối chiếu tiền đơn hàng với bản ghi tiền nhận; không tự xác minh khi có chênh lệch."
              action={
                <FilterSelect
                  label="Trạng thái đối soát"
                  value={recon}
                  onChange={(v) => {
                    setRecon(v);
                    reportsPage.setPage(1);
                  }}
                  all="Tất cả đối soát"
                  options={{
                    difference: 'Có chênh lệch',
                    verified: 'Đã xác minh thanh toán',
                    pending: 'Chưa xác minh thanh toán',
                  }}
                />
              }
            >
              <DataTable
                rows={reportsPage.rows}
                rowKey={(o) => o.id}
                columns={[
                  { key: 'id', label: 'Đơn hàng', render: (o) => o.id },
                  { key: 'amount', label: 'Dự kiến', render: (o) => adminMoney(o.amount) },
                  { key: 'received', label: 'Đã nhận', render: (o) => adminMoney(o.received ?? 0) },
                  {
                    key: 'difference',
                    label: 'Chênh lệch',
                    render: (o) => (
                      <span className={o.received !== o.amount ? 'text-red-700' : ''}>
                        {adminMoney((o.received ?? 0) - o.amount)}
                      </span>
                    ),
                  },
                  {
                    key: 'state',
                    label: 'Thanh toán',
                    render: (o) => <StateBadge value={o.payment} labels={PAYMENT_STATES} />,
                  },
                  {
                    key: 'action',
                    label: 'Thao tác',
                    render: () => (
                      <Link href="/admin/payments" className="admin-link">
                        Tra cứu thanh toán
                      </Link>
                    ),
                  },
                ]}
              />
              <Pagination {...reportsPage} onChange={reportsPage.setPage} noun="giao dịch" />
            </Panel>
          )}
        </div>
      )}
      <p className="text-xs leading-5 text-muted">
        Số liệu minh họa dòng tiền dịch vụ trong bộ dữ liệu mẫu, chưa phải doanh thu kế toán. Các
        gói miễn phí không được cộng vào tiền thu.
      </p>
    </div>
  );
}
