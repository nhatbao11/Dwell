'use client';
import { useState } from 'react';
import { ChevronDown, Download, Info, RotateCcw } from '@/components/ui/icons';
import { Alert } from '@/components/ui/Alert';
import { useToast } from '@/components/providers/ToastProvider';
import type { FinancePreviewData } from './finance-types';
import {
  financeRange,
  summarizeFinance,
  financePackages,
  financeBuckets,
  FINANCE_PERIODS,
  FINANCE_REPORTS,
  type FinanceReport,
} from './finance-model';
import { FinanceOverview } from './components/FinanceOverview';
import { FinanceAnalysis } from './components/FinanceAnalysis';
import { FinanceCustomers } from './components/FinanceCustomers';
import { FinanceReports } from './components/FinanceReports';
import { AdminDialog } from './components/AdminUI';
import { handleTabKey } from './components/OperationsUI';
import { adminDate } from './config';
import { exportCsv } from './operations-config';
import './finance.css';
const tabs = ['Tổng quan', 'Phân tích doanh số', 'Khách hàng & Chuyển đổi', 'Báo cáo & Đối soát'];
export function AdminFinanceView({ data }: { data: FinancePreviewData }) {
  const [tab, setTab] = useState(0),
    [period, setPeriod] = useState('30'),
    [from, setFrom] = useState('2026-10-04'),
    [to, setTo] = useState('2026-11-02'),
    [pkg, setPkg] = useState('all'),
    [status, setStatus] = useState('all'),
    [exportOpen, setExportOpen] = useState(false),
    [report, setReport] = useState<FinanceReport>('sales');
  const { notify } = useToast();
  const range = financeRange(data.snapshot, period, from, to),
    current = summarizeFinance(
      data.sessions,
      range.start,
      Math.min(range.end, Date.parse(data.snapshot)),
    ),
    previous = summarizeFinance(data.sessions, range.previousStart, range.previousEnd),
    rows = financePackages(data, current),
    points = financeBuckets(range, data.sessions);
  const rangeLabel = range.valid
    ? `${adminDate(new Date(range.start).toISOString())} – ${adminDate(new Date(range.end).toISOString())}`
    : 'Khoảng thời gian chưa hợp lệ';
  function doExport(type: FinanceReport) {
    let records: (string | number)[][] = [];
    if (type === 'sales')
      records = [
        ['Mốc thời gian', 'Doanh số đã xác minh'],
        ...points.map((p) => [p.label, p.value]),
      ];
    if (type === 'package')
      records = [
        [
          'Service Package ID',
          'Tên gói',
          'Giá hiện tại',
          'Số gói đã bán',
          'Doanh số',
          'Tỷ trọng %',
          'Số người mua',
        ],
        ...rows.map((p) => [
          p.id,
          p.name,
          p.price,
          p.orders,
          p.gross,
          p.share.toFixed(1),
          p.buyers,
        ]),
      ];
    if (type === 'orders')
      records = [
        [
          'Order ID',
          'Ngày',
          'User ID',
          'Gói',
          'Số tiền xác minh',
          'Trạng thái thanh toán',
          'Đối soát',
          'Kích hoạt',
          'Hóa đơn',
        ],
        ...current.list
          .filter((s) => s.order)
          .map((s) => [
            s.order,
            adminDate(s.at),
            s.userId,
            s.pkg.name,
            s.verified ?? '',
            s.payStatus,
            s.recon,
            s.activation,
            s.invoice,
          ]),
      ];
    if (type === 'customers')
      records = [
        ['User ID', 'Số đơn đã thanh toán', 'Doanh số', 'Lần mua đầu tiên', 'Loại trong kỳ'],
        ...current.buyers.map((id) => {
          const list = current.paid.filter((s) => s.userId === id),
            first = data.sessions
              .filter((s) => s.userId === id && s.payStatus === 'Đã thanh toán')
              .map((s) => s.at)
              .sort()[0];
          return [
            id,
            list.length,
            list.reduce((t, s) => t + (s.verified ?? 0), 0),
            adminDate(first),
            Date.parse(first) >= range.start ? 'Mua mới' : 'Mua lại',
          ];
        }),
      ];
    if (type === 'recon')
      records = [
        [
          'Ngày',
          'Order ID',
          'Payment ID',
          'Dự kiến',
          'Xác minh',
          'Chênh lệch',
          'Trạng thái đối soát',
        ],
        ...current.list
          .filter((s) => s.verified !== null)
          .map((s) => [
            adminDate(s.at),
            s.order,
            `PAY-${s.sid.slice(4)}`,
            s.expected ?? '',
            s.verified ?? '',
            (s.verified ?? 0) - (s.expected ?? 0),
            s.recon,
          ]),
      ];
    if (records.length <= 1 || !current.list.length) {
      notify({ tone: 'info', message: 'Không có dữ liệu trong khoảng thời gian đang lọc' });
      return;
    }
    const name = `dwell-${type}-${adminDate(new Date(range.start).toISOString()).replaceAll('/', '-')}_${adminDate(new Date(range.end).toISOString()).replaceAll('/', '-')}.csv`;
    exportCsv(name, records);
    notify({ tone: 'success', message: `Đã tạo ${name} · ${records.length - 1} dòng` });
  }
  function openExport(type: FinanceReport = 'sales') {
    setReport(type);
    setExportOpen(true);
  }
  return (
    <div className="finance-workspace">
      <div className="finance-topbar">
        <nav aria-label="Đường dẫn tài chính">
          <span>Quản trị</span>
          <span>/</span>
          <strong>Tài chính</strong>
        </nav>
        <div className="finance-toolbar">
          <div className="finance-period">
            <select
              aria-label="Thời gian tài chính"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
            >
              {FINANCE_PERIODS.map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
            <ChevronDown size={13} />
          </div>
          {period === 'custom' && (
            <div className="finance-custom">
              <input
                aria-label="Từ ngày"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
              <span>→</span>
              <input
                aria-label="Đến ngày"
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </div>
          )}
          <button
            type="button"
            className="finance-icon-button"
            aria-label="Làm mới dữ liệu"
            title="Làm mới dữ liệu"
            onClick={() => notify({ tone: 'success', message: 'Đã đọc lại dữ liệu tài chính' })}
          >
            <RotateCcw size={14} />
          </button>
          <button className="finance-primary" disabled={!range.valid} onClick={() => openExport()}>
            <Download size={13} />
            Xuất báo cáo
          </button>
        </div>
      </div>
      <div className="finance-heading">
        <div>
          <h1>Tài chính</h1>
          <p>Theo dõi doanh số, hiệu quả kinh doanh và dòng tiền trên DWELL.</p>
        </div>
        <div className="finance-range">
          <span>
            <Info size={12} />
            Dữ liệu minh họa
          </span>
          <small>{rangeLabel}</small>
        </div>
      </div>
      <div className="finance-tabs-row">
        <div className="finance-tabs" role="tablist" aria-label="Báo cáo tài chính">
          {tabs.map((label, i) => (
            <button
              key={label}
              id={`finance-tab-${i}`}
              role="tab"
              aria-controls={`finance-panel-${i}`}
              aria-selected={tab === i}
              tabIndex={tab === i ? 0 : -1}
              onKeyDown={(e) => handleTabKey(e, i, tabs.length, setTab)}
              onClick={() => setTab(i)}
            >
              {label}
            </button>
          ))}
        </div>
        <p>Cập nhật 02/11/2026 · 10:35 · Giờ Việt Nam (UTC+7)</p>
      </div>
      {!range.valid ? (
        <Alert tone="error">Chọn khoảng thời gian hợp lệ, tối đa 366 ngày.</Alert>
      ) : (
        <div
          className="finance-content"
          id={`finance-panel-${tab}`}
          role="tabpanel"
          aria-labelledby={`finance-tab-${tab}`}
        >
          {tab === 0 && (
            <FinanceOverview
              current={current}
              previous={previous}
              rows={rows}
              points={points}
              end={range.end}
            />
          )}
          {tab === 1 && (
            <FinanceAnalysis
              rows={rows}
              current={current}
              previous={previous}
              pkg={pkg}
              setPkg={setPkg}
              status={status}
              setStatus={setStatus}
            />
          )}
          {tab === 2 && (
            <FinanceCustomers
              current={current}
              sessions={data.sessions}
              rows={rows}
              start={range.start}
            />
          )}
          {tab === 3 && (
            <FinanceReports
              key={`${period}-${from}-${to}`}
              current={current}
              onExport={openExport}
            />
          )}
        </div>
      )}
      <AdminDialog open={exportOpen} onClose={() => setExportOpen(false)} title="Xuất báo cáo">
        <p className="finance-dialog-note">Khoảng thời gian: {rangeLabel}</p>
        <div className="finance-report-choices">
          {Object.entries(FINANCE_REPORTS).map(([value, label]) => (
            <label key={value}>
              <input
                type="radio"
                name="finance-report"
                value={value}
                checked={report === value}
                onChange={() => setReport(value as FinanceReport)}
              />
              {label}
            </label>
          ))}
        </div>
        <p className="finance-note">
          Tệp CSV UTF-8 có BOM. Chỉ xuất dữ liệu trong phạm vi lọc; không xuất tệp rỗng.
        </p>
        <div className="finance-dialog-actions">
          <button onClick={() => setExportOpen(false)}>Hủy</button>
          <button
            className="finance-primary"
            onClick={() => {
              setExportOpen(false);
              doExport(report);
            }}
          >
            Xuất tệp
          </button>
        </div>
      </AdminDialog>
    </div>
  );
}
