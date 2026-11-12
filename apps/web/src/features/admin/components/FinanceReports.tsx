import { StatusBadge } from '@/components/ui/StatusBadge';
import { ChevronLeft, ChevronRight, CircleCheck, Download } from '@/components/ui/icons';
import { useState } from 'react';
import type { FinanceSummary, FinanceReport } from '../finance-model';
import { FINANCE_REPORTS, financeMoney } from '../finance-model';
import { adminDate, normalizeSearch } from '../config';
import { FinanceCard, FinanceRows } from './FinanceUI';

export function FinanceReports({
  current,
  onExport,
  onReconcile,
  reconcilingId,
}: {
  current: FinanceSummary;
  onExport: (type: FinanceReport) => void;
  onReconcile?: (sid: string) => Promise<void> | void;
  reconcilingId?: string | null;
}) {
  const [recon, setRecon] = useState('all'),
    [query, setQuery] = useState(''),
    [page, setPage] = useState(1),
    [report, setReport] = useState<FinanceReport>('sales');

  const all = current.list.filter((s) => s.verified !== null),
    unreconciled = all.filter((s) => s.recon !== 'Đã đối soát');
  const q = normalizeSearch(query);
  const filtered = all.filter(
    (s) =>
      (recon === 'all' ||
        (recon === 'verified' ? s.recon === 'Đã đối soát' : s.recon !== 'Đã đối soát')) &&
      (!q ||
        normalizeSearch(
          `${s.order} PAY-${s.sid.slice(4)} ${s.userId} ${s.userName ?? ''} ${s.pkg.name}`,
        ).includes(q)),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / 8)),
    activePage = Math.min(page, pages),
    visible = filtered.slice((activePage - 1) * 8, activePage * 8);

  return (
    <>
      <div className="finance-report-grid">
        <FinanceCard title="Tổng hợp dòng tiền">
          <FinanceRows
            rows={[
              ['Tổng tiền thanh toán hợp lệ', financeMoney(current.gross)],
              ['Tổng tiền hoàn thực tế', financeMoney(current.refunds)],
              ['Thu ròng sau hoàn tiền', <strong key="net">{financeMoney(current.net)}</strong>],
              [
                'Tổng phí thanh toán đã ghi nhận',
                <span key="fees" className="text-muted">
                  Chưa ghi nhận
                </span>,
              ],
              [
                'Tiền thực nhận sau phí',
                <span key="received" className="text-muted">
                  Chưa đủ dữ liệu đối soát
                </span>,
              ],
              [
                'Số tiền chưa đối soát',
                financeMoney(unreconciled.reduce((t, s) => t + (s.verified ?? 0), 0)),
              ],
              [
                'Chênh lệch đối soát',
                <span key="diff" className="text-error">
                  {financeMoney(
                    all.reduce((t, s) => t + Math.abs((s.verified ?? 0) - (s.expected ?? 0)), 0),
                  )}
                </span>,
              ],
            ]}
          />
          <p className="finance-note finance-note-bordered">
            Các giao dịch có chênh lệch hoặc chờ đối soát có thể được Admin kiểm tra và xác nhận đối
            soát trực tiếp bên dưới.
          </p>
        </FinanceCard>

        <FinanceCard title="Tổng hợp hóa đơn">
          <FinanceRows
            rows={[
              ['Yêu cầu hóa đơn', current.paid.length],
              ...['Đã phát hành', 'Chờ phát hành', 'Phát hành lỗi', 'Cần điều chỉnh'].map(
                (label) =>
                  [label, current.paid.filter((s) => s.invoice === label).length] as [
                    string,
                    number,
                  ],
              ),
            ]}
          />
          <p className="finance-note finance-note-bordered">
            Tổng hợp trạng thái hóa đơn của các giao dịch đã thanh toán trong kỳ đang chọn.
          </p>
        </FinanceCard>
      </div>

      <FinanceCard
        title="Tình trạng đối soát"
        description="Đối chiếu số tiền dự kiến, số tiền xác minh và xác nhận đối soát giao dịch"
      >
        <div className="finance-inline-filters flex-wrap">
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm Order ID, Payment ID, người mua..."
            className="h-9 min-w-[200px] flex-1 rounded-lg border border-[#d4dae3] bg-white px-3 text-xs text-ink focus:border-navy focus:outline-none sm:max-w-xs"
          />
          <select
            aria-label="Lọc trạng thái đối soát"
            value={recon}
            onChange={(e) => {
              setRecon(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">Tất cả trạng thái ({all.length})</option>
            <option value="verified">Đã đối soát ({all.length - unreconciled.length})</option>
            <option value="pending">Cần đối soát ({unreconciled.length})</option>
          </select>
          <small>{filtered.length} giao dịch</small>
        </div>

        {/* Mobile Cards */}
        <div className="space-y-3 md:hidden">
          {visible.map((s) => {
            const diff = (s.verified ?? 0) - (s.expected ?? 0),
              verified = s.recon === 'Đã đối soát';
            return (
              <div
                key={s.sid}
                className="rounded-xl border border-border bg-surface/40 p-3.5 transition-colors hover:bg-surface"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-navy">
                      {s.order || s.sid}
                    </span>
                    <span className="mt-0.5 block font-mono text-[11px] text-muted">
                      PAY-{s.sid.slice(4)} · {adminDate(s.at)}
                    </span>
                  </div>
                  <StatusBadge tone={verified ? 'success' : 'error'} dot>
                    {verified ? 'Đã đối soát' : diff ? 'Có chênh lệch' : 'Chờ đối soát'}
                  </StatusBadge>
                </div>

                <div className="mt-2 text-xs text-muted">
                  <span>Khách hàng: </span>
                  <strong className="text-navy">{s.userName || s.userId}</strong>
                  <span> · Gói {s.pkg.name}</span>
                </div>

                <div className="mt-2.5 grid grid-cols-3 gap-2 rounded-lg border border-border/70 bg-white p-2.5 text-center text-xs">
                  <div>
                    <span className="block text-[10px] text-muted">Dự kiến</span>
                    <strong className="text-navy">{financeMoney(s.expected ?? 0)}</strong>
                  </div>
                  <div>
                    <span className="block text-[10px] text-muted">Xác minh</span>
                    <strong className="text-navy">{financeMoney(s.verified ?? 0)}</strong>
                  </div>
                  <div>
                    <span className="block text-[10px] text-muted">Chênh lệch</span>
                    <strong className={diff ? 'text-error' : 'text-success'}>
                      {diff ? `${diff > 0 ? '+' : '−'}${financeMoney(Math.abs(diff))}` : '0 đ'}
                    </strong>
                  </div>
                </div>

                {!verified && onReconcile && (
                  <div className="mt-3 flex justify-end">
                    <button
                      type="button"
                      disabled={reconcilingId === s.sid}
                      onClick={() => void onReconcile(s.sid)}
                      className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
                    >
                      <CircleCheck size={13} />
                      {reconcilingId === s.sid ? 'Đang lưu...' : 'Xác nhận đối soát khớp'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
          {!visible.length && <p className="finance-note">Không có giao dịch phù hợp bộ lọc.</p>}
        </div>

        {/* Desktop Table */}
        <div className="finance-table-scroll hidden md:block">
          <table className="finance-data-table finance-recon-table">
            <thead>
              <tr>
                {[
                  'Ngày',
                  'Order ID',
                  'Payment ID',
                  'Khách hàng & Gói',
                  'Dự kiến',
                  'Xác minh',
                  'Thực nhận',
                  'Chênh lệch',
                  'Trạng thái',
                  'Thao tác',
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((s) => {
                const diff = (s.verified ?? 0) - (s.expected ?? 0),
                  verified = s.recon === 'Đã đối soát';
                return (
                  <tr key={s.sid}>
                    <td>{adminDate(s.at)}</td>
                    <td className="font-mono">{s.order}</td>
                    <td className="font-mono">PAY-{s.sid.slice(4)}</td>
                    <td className="!text-left">
                      <span className="font-medium text-navy">{s.userName || s.userId}</span>
                      <small>{s.pkg.name}</small>
                    </td>
                    <td>{financeMoney(s.expected ?? 0)}</td>
                    <td>{financeMoney(s.verified ?? 0)}</td>
                    <td>{verified ? financeMoney(s.verified ?? 0) : 'Chưa có'}</td>
                    <td className={diff ? 'text-error' : ''}>
                      {diff ? `${diff > 0 ? '+' : '−'}${financeMoney(Math.abs(diff))}` : '0 đ'}
                    </td>
                    <td>
                      <StatusBadge tone={verified ? 'success' : 'error'} dot>
                        {verified ? 'Đã đối soát' : diff ? 'Có chênh lệch' : 'Chờ đối soát'}
                      </StatusBadge>
                    </td>
                    <td>
                      {!verified && onReconcile ? (
                        <button
                          type="button"
                          disabled={reconcilingId === s.sid}
                          onClick={() => void onReconcile(s.sid)}
                          className="inline-flex items-center gap-1 rounded-md border border-navy/20 bg-surface px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-navy hover:text-white disabled:opacity-50"
                        >
                          <CircleCheck size={12} />
                          {reconcilingId === s.sid ? 'Đang lưu...' : 'Xác nhận'}
                        </button>
                      ) : (
                        <span className="text-[11px] text-muted">Hoàn tất</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!visible.length && <p className="finance-note">Không có giao dịch phù hợp bộ lọc.</p>}
        </div>

        <div className="finance-pagination">
          <span>
            Trang {activePage}/{pages}
          </span>
          <div>
            <button
              type="button"
              aria-label="Trang trước"
              disabled={activePage === 1}
              onClick={() => setPage(activePage - 1)}
            >
              <ChevronLeft size={14} />
            </button>
            <button
              type="button"
              aria-label="Trang sau"
              disabled={activePage === pages}
              onClick={() => setPage(activePage + 1)}
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </FinanceCard>

      <FinanceCard title="Xuất báo cáo">
        <div className="finance-export-row">
          <label>
            Loại báo cáo
            <select
              aria-label="Loại báo cáo"
              value={report}
              onChange={(e) => setReport(e.target.value as FinanceReport)}
            >
              {Object.entries(FINANCE_REPORTS).map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
            <small>
              Tệp CSV UTF-8 có BOM, chỉ chứa dữ liệu trong khoảng thời gian đang lọc. Tên tệp có
              ngày và khoảng thời gian.
            </small>
          </label>
          <button type="button" className="finance-primary" onClick={() => onExport(report)}>
            <Download size={13} />
            Xuất CSV
          </button>
        </div>
      </FinanceCard>

      <p className="finance-footnote">
        Dữ liệu đối soát và giao dịch được lưu trực tiếp trong cơ sở dữ liệu PostgreSQL (`dwell`).
      </p>
    </>
  );
}
