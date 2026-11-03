import { StatusBadge } from '@/components/ui/StatusBadge';
import { ChevronLeft, ChevronRight, Download } from '@/components/ui/icons';
import { useState } from 'react';
import type { FinanceSummary, FinanceReport } from '../finance-model';
import { FINANCE_REPORTS, financeMoney } from '../finance-model';
import { adminDate } from '../config';
import { FinanceCard, FinanceRows } from './FinanceUI';
export function FinanceReports({
  current,
  onExport,
}: {
  current: FinanceSummary;
  onExport: (type: FinanceReport) => void;
}) {
  const [recon, setRecon] = useState('all'),
    [page, setPage] = useState(1),
    [report, setReport] = useState<FinanceReport>('sales');
  const all = current.list.filter((s) => s.verified !== null),
    unreconciled = all.filter((s) => s.recon !== 'Đã đối soát');
  const filtered = all.filter(
    (s) =>
      recon === 'all' ||
      (recon === 'verified' ? s.recon === 'Đã đối soát' : s.recon !== 'Đã đối soát'),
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
            Chưa có sao kê ngân hàng và phí thanh toán nên chưa xác định tiền thực nhận. Không gán
            phí bằng 0 khi chưa có nguồn dữ liệu.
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
            Chỉ đọc trạng thái từ Tab Xuất hóa đơn. Tab Tài chính không phát hành hay điều chỉnh hóa
            đơn.
          </p>
        </FinanceCard>
      </div>
      <FinanceCard
        title="Tình trạng đối soát"
        description="Đối chiếu số tiền dự kiến, số tiền xác minh và tiền thực nhận"
      >
        <div className="finance-inline-filters">
          <select
            aria-label="Lọc trạng thái đối soát"
            value={recon}
            onChange={(e) => {
              setRecon(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="verified">Đã đối soát</option>
            <option value="pending">Cần đối soát</option>
          </select>
          <small>{filtered.length} giao dịch</small>
        </div>
        <div className="finance-table-scroll">
          <table className="finance-data-table finance-recon-table">
            <thead>
              <tr>
                {[
                  'Ngày',
                  'Order ID',
                  'Payment ID',
                  'Dự kiến',
                  'Xác minh',
                  'Thực nhận',
                  'Chênh lệch',
                  'Trạng thái',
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
                    <td>{s.order}</td>
                    <td>PAY-{s.sid.slice(4)}</td>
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
              aria-label="Trang trước"
              disabled={activePage === 1}
              onClick={() => setPage(activePage - 1)}
            >
              <ChevronLeft size={14} />
            </button>
            <button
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
          <button className="finance-primary" onClick={() => onExport(report)}>
            <Download size={13} />
            Xuất CSV
          </button>
        </div>
      </FinanceCard>
      <p className="finance-footnote">
        Báo cáo định kỳ theo ngày/tuần/tháng/năm, so sánh kỳ và mục tiêu doanh số cần backend lập
        lịch; bản dựng chưa gửi email tự động.
      </p>
    </>
  );
}
