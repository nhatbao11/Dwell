import { Calculator, Percent, Repeat, UserPlus, Users } from '@/components/ui/icons';
import type { FinanceSession } from '../finance-types';
import type { FinancePackageRow, FinanceSummary } from '../finance-model';
import { financeMoney, financePercent } from '../finance-model';
import { FinanceCard, FinanceKpi, FinanceRows } from './FinanceUI';
export function FinanceCustomers({
  current,
  sessions,
  rows,
  start,
}: {
  current: FinanceSummary;
  sessions: FinanceSession[];
  rows: FinancePackageRow[];
  start: number;
}) {
  const firstPaid = new Map<string, number>();
  for (const s of sessions.filter((s) => s.payStatus === 'Đã thanh toán'))
    firstPaid.set(s.userId, Math.min(firstPaid.get(s.userId) ?? Infinity, Date.parse(s.at)));
  const first = current.buyers.filter((id) => (firstPaid.get(id) ?? 0) >= start).length,
    repeat = current.buyers.length - first;
  const steps = [
    'Chọn gói',
    'Thông tin xuất hóa đơn',
    'Xác nhận đơn hàng',
    'Thanh toán QR',
    'Thanh toán thành công',
  ].map((name, i) => ({
    name,
    count: i === 4 ? current.paid.length : current.list.filter((s) => s.stoppedAt >= i + 1).length,
  }));
  const qr = steps[3].count;
  return (
    <>
      <div className="finance-kpis finance-kpis-five">
        <FinanceKpi
          label="Khách hàng trả phí"
          value={current.buyers.length}
          note="User ID duy nhất trong kỳ"
          icon={Users}
        />
        <FinanceKpi
          label="Khách mua lần đầu"
          value={first}
          note="Lần thanh toán hợp lệ đầu tiên trong kỳ"
          icon={UserPlus}
        />
        <FinanceKpi
          label="Khách mua lại"
          value={repeat}
          note="Đã có giao dịch trước kỳ đang xét"
          icon={Repeat}
        />
        <FinanceKpi
          label="Tỷ lệ mua lại"
          value={
            current.buyers.length ? financePercent((repeat / current.buyers.length) * 100) : '—'
          }
          note="Khách mua lại / tổng khách mua"
          icon={Percent}
        />
        <FinanceKpi
          label="Doanh số / khách"
          value={financeMoney(current.buyers.length ? current.gross / current.buyers.length : 0)}
          note="Doanh số chia số khách trả phí"
          icon={Calculator}
        />
      </div>
      <div className="finance-customer-grid">
        <FinanceCard
          title="Phễu chuyển đổi thanh toán"
          description="Số phiên checkout theo từng bước, đếm theo checkout session"
          caption={`Hoàn tất ${steps[0].count ? financePercent((current.paid.length / steps[0].count) * 100) : '—'}`}
        >
          {steps.map((step, i) => (
            <div className="finance-funnel-row" key={step.name}>
              <div>
                <span>
                  {i + 1}. {step.name}
                </span>
                <span>
                  {step.count} phiên{' '}
                  <small>
                    {i === 0
                      ? '100%'
                      : steps[i - 1].count
                        ? financePercent((step.count / steps[i - 1].count) * 100)
                        : '0%'}
                  </small>
                </span>
              </div>
              <progress value={step.count} max={steps[0].count || 1} />
            </div>
          ))}
        </FinanceCard>
        <FinanceCard title="Thanh toán QR">
          <FinanceRows
            rows={[
              ['Số đơn mở QR', qr],
              ['Thanh toán thành công', current.paid.length],
              ['Đơn hết hạn', current.list.filter((s) => s.payStatus === 'Hết hạn').length],
              [
                'Đơn cần đối soát',
                current.list.filter((s) => s.payStatus === 'Cần đối soát').length,
              ],
              [
                'Thời gian thanh toán trung bình',
                <span className="text-muted" key="unknown">
                  Chưa đủ dữ liệu
                </span>,
              ],
            ]}
          />
          <p className="finance-note finance-note-bordered">
            Mở QR không đồng nghĩa đã thanh toán. Tỷ lệ thành công trên số phiên mở QR:{' '}
            {qr ? financePercent((current.paid.length / qr) * 100) : '—'}.
          </p>
        </FinanceCard>
      </div>
      <FinanceCard title="Khách hàng theo gói">
        <div className="finance-table-scroll">
          <table className="finance-data-table">
            <thead>
              <tr>
                {['Gói dịch vụ', 'Khách mua', 'Mới', 'Mua lại', 'Doanh số'].map((s) => (
                  <th key={s}>{s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>
                    {p.name}
                    <small>{p.id}</small>
                  </td>
                  <td>{p.buyers}</td>
                  <td>{p.buyers - p.repeat}</td>
                  <td>{p.repeat}</td>
                  <td>{financeMoney(p.gross)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </FinanceCard>
      <p className="finance-disclaimer">
        Khách mua mới là User ID có lần thanh toán hợp lệ đầu tiên trong kỳ; khách mua lại đã có
        giao dịch trước kỳ đang xét. Phễu và số phiên checkout là dữ liệu minh họa có mã phiên
        riêng, không suy ra từ danh sách đơn hàng và chưa có event tracking thật.
      </p>
    </>
  );
}
