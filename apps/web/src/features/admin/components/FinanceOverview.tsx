import { StatusBadge } from '@/components/ui/StatusBadge';
import Link from 'next/link';
import {
  Banknote,
  Calculator,
  Receipt,
  TrendingDown,
  TrendingUp,
  Wallet,
} from '@/components/ui/icons';
import type { FinancePackageRow, FinanceSummary } from '../finance-model';
import { financeMoney, financePercent } from '../finance-model';
import { FinanceCard, FinanceKpi } from './FinanceUI';
import { FinanceChart } from './FinanceChart';

export function FinanceOverview({
  current,
  previous,
  rows,
  points,
  end,
  onSelectTab,
}: {
  current: FinanceSummary;
  previous: FinanceSummary;
  rows: FinancePackageRow[];
  points: { label: string; value: number; previous: number }[];
  end: number;
  onSelectTab?: (tabIndex: number) => void;
}) {
  const growth = previous.gross ? ((current.gross - previous.gross) / previous.gross) * 100 : null;
  const alerts = [
    {
      title: 'Giao dịch cần đối soát',
      count: current.list.filter((s) => s.payStatus === 'Cần đối soát').length,
      high: true,
      target: 'payments',
      tabIndex: 3,
    },
    {
      title: 'Thanh toán thành công nhưng chưa kích hoạt',
      count: current.paid.filter((s) => s.activation === 'Kích hoạt lỗi').length,
      high: true,
      target: 'payments',
      tabIndex: 3,
    },
    {
      title: 'Khoản hoàn tiền cần theo dõi',
      count: current.paid.filter((s) => s.refund > 0).length,
      high: false,
      target: 'payments',
      tabIndex: 3,
    },
    {
      title: 'Hóa đơn phát hành lỗi',
      count: current.paid.filter((s) => s.invoice === 'Phát hành lỗi').length,
      high: true,
      target: 'invoices',
      tabIndex: 3,
    },
    {
      title: 'Hóa đơn chờ phát hành quá 2 giờ',
      count: current.paid.filter(
        (s) => s.invoice === 'Chờ phát hành' && end - Date.parse(s.at) > 7200000,
      ).length,
      high: false,
      target: 'invoices',
      tabIndex: 3,
    },
  ].filter((a) => a.count > 0);

  return (
    <>
      <div className="finance-kpis">
        <FinanceKpi
          label="Doanh số thanh toán"
          value={financeMoney(current.gross)}
          icon={Wallet}
          note={`Đơn đã xác minh trong kỳ · ${growth === null ? 'Không có cơ sở so sánh' : `${financePercent(growth)} so với kỳ trước`}`}
        >
          {growth !== null && (
            <span className={`finance-growth ${growth < 0 ? 'finance-growth-down' : ''}`}>
              {growth < 0 ? <TrendingDown size={11} /> : <TrendingUp size={11} />}{' '}
              {financePercent(growth)}
            </span>
          )}
        </FinanceKpi>
        <FinanceKpi
          label="Đơn đã thanh toán"
          value={current.orders}
          icon={Receipt}
          note={`Mỗi Order ID tính một lần · kỳ trước ${previous.orders} đơn`}
        />
        <FinanceKpi
          label="Giá trị đơn trung bình"
          value={current.orders ? financeMoney(current.aov) : '—'}
          icon={Calculator}
          note="AOV = doanh số / số đơn đã thanh toán"
        />
        <FinanceKpi
          label="Thu ròng sau hoàn tiền"
          value={financeMoney(current.net)}
          icon={Banknote}
          note={`Doanh số − hoàn tiền thực tế ${financeMoney(current.refunds)} · chưa trừ phí`}
        />
      </div>

      <div className="finance-charts">
        <FinanceCard
          title="Xu hướng doanh số"
          description="Doanh số đã xác minh theo mốc thời gian, so với kỳ trước"
          caption={`${points.length} mốc`}
        >
          <FinanceChart
            kind="line"
            labels={points.map((p) => p.label)}
            values={points.map((p) => p.value)}
            previous={points.map((p) => p.previous)}
          />
        </FinanceCard>
        <FinanceCard
          title="Cơ cấu doanh số"
          description="Doanh số theo gói trong nhóm Gói đăng tin"
        >
          <FinanceChart
            kind="doughnut"
            labels={rows.map((p) => p.name)}
            values={rows.map((p) => p.gross)}
          />
        </FinanceCard>
      </div>

      <div className="finance-bottom-grid">
        <FinanceCard
          title="Gói dịch vụ bán chạy"
          description="Sắp xếp theo doanh số giảm dần"
          caption={`${rows.filter((r) => r.orders > 0).length} gói có doanh số`}
        >
          {/* Mobile Card List */}
          <div className="space-y-2.5 md:hidden">
            {rows.map((r, idx) => (
              <div
                key={r.id}
                className="rounded-xl border border-border bg-surface/40 p-3.5 transition-colors hover:bg-surface"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex size-5 items-center justify-center rounded-full bg-navy/10 text-[11px] font-bold text-navy">
                        {idx + 1}
                      </span>
                      <span className="font-semibold text-navy">{r.name}</span>
                    </div>
                    <span className="mt-0.5 block font-mono text-[11px] text-muted">
                      {r.id} · {r.credits} lượt · {r.term} ngày
                    </span>
                  </div>
                  <div className="text-right">
                    <strong className="block text-sm font-bold text-navy">
                      {financeMoney(r.gross)}
                    </strong>
                    <span className="text-[11px] text-muted">
                      {r.orders} đơn · {financePercent(r.share)}
                    </span>
                  </div>
                </div>
                <progress value={r.share} max={100} className="!mt-2.5" />
                <div className="mt-2 flex items-center justify-between text-[11px] text-muted">
                  <span>Đơn giá: {financeMoney(r.price)}</span>
                  <span>TB/đơn: {financeMoney(r.aov)}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="finance-table-scroll hidden md:block">
            <table className="finance-sales">
              <thead>
                <tr>
                  {['Gói dịch vụ', 'Đã bán', 'Doanh số', 'Tỷ trọng', 'Giá trị đơn TB'].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <span className="font-medium text-navy">{r.name}</span>
                      <small>
                        {r.id} · {r.credits} lượt
                      </small>
                    </td>
                    <td>{r.orders}</td>
                    <td className="font-semibold text-navy">{financeMoney(r.gross)}</td>
                    <td>{financePercent(r.share)}</td>
                    <td>{financeMoney(r.aov)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </FinanceCard>

        <FinanceCard
          title="Cần chú ý"
          description="Tổng hợp cảnh báo giao dịch & hóa đơn cần kiểm tra trong kỳ"
        >
          {alerts.map((a) => (
            <div className="finance-alert" key={a.title}>
              <div>
                <p className="font-medium text-navy">{a.title}</p>
                <small>Nguồn: dữ liệu thanh toán và hóa đơn trong kỳ</small>
              </div>
              <strong>{a.count}</strong>
              <StatusBadge tone={a.high ? 'error' : 'warning'} dot>
                {a.high ? 'Cao' : 'Trung bình'}
              </StatusBadge>
              <div className="flex items-center gap-1.5">
                {onSelectTab && (
                  <button
                    type="button"
                    onClick={() => onSelectTab(a.tabIndex)}
                    className="rounded-md border border-border bg-surface px-2.5 py-1 text-[11.5px] font-medium text-navy hover:border-navy"
                  >
                    Đối soát
                  </button>
                )}
                <Link href={`/admin/${a.target}`} aria-label={`${a.title} — Mở tab`}>
                  Mở tab
                </Link>
              </div>
            </div>
          ))}
          {!alerts.length && (
            <p className="finance-note">Không có mục cần chú ý trong kỳ đang lọc.</p>
          )}
        </FinanceCard>
      </div>

      <p className="finance-footnote">
        Số liệu doanh số được tổng hợp trực tiếp từ các phiên thanh toán đã xác minh và các gói dịch
        vụ trả phí đang hoạt động trên DWELL.
      </p>
    </>
  );
}
