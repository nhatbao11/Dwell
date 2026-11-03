import { Calculator, Package, TrendingUp, Users, Wallet, RotateCcw } from '@/components/ui/icons';
import { useState } from 'react';
import type { FinancePackageRow, FinanceSummary } from '../finance-model';
import { financeMoney, financePercent } from '../finance-model';
import { FinanceCard, FinanceKpi, FinanceRows } from './FinanceUI';
import { FinanceChart } from './FinanceChart';
export function FinanceAnalysis({
  rows,
  current,
  previous,
  pkg,
  setPkg,
  status,
  setStatus,
}: {
  rows: FinancePackageRow[];
  current: FinanceSummary;
  previous: FinanceSummary;
  pkg: string;
  setPkg: (s: string) => void;
  status: string;
  setStatus: (s: string) => void;
}) {
  const [sort, setSort] = useState<{ key: keyof FinancePackageRow; direction: number }>({
    key: 'gross',
    direction: -1,
  });
  const filtered = rows.filter(
    (p) => (pkg === 'all' || p.id === pkg) && (status === 'all' || p.status === status),
  );
  const sorted = [...filtered].sort((a, b) => {
    const av = a[sort.key],
      bv = b[sort.key];
    return (
      (typeof av === 'string' ? av.localeCompare(String(bv)) : Number(av) - Number(bv)) *
      sort.direction
    );
  });
  const gross = filtered.reduce((t, p) => t + p.gross, 0),
    orders = filtered.reduce((t, p) => t + p.orders, 0),
    granted = filtered.reduce((t, p) => t + p.granted, 0),
    used = filtered.reduce((t, p) => t + p.used, 0),
    growth = previous.gross ? ((gross - previous.gross) / previous.gross) * 100 : null;
  const heads: [string, keyof FinancePackageRow][] = [
    ['Service Package ID', 'id'],
    ['Tên gói', 'name'],
    ['Giá hiện tại', 'price'],
    ['Đã bán', 'orders'],
    ['Doanh số', 'gross'],
    ['Tỷ trọng', 'share'],
    ['Người mua', 'buyers'],
    ['Mua lại', 'repeat'],
  ];
  return (
    <>
      <div className="finance-filters">
        <select aria-label="Lọc nhóm dịch vụ">
          <option>Tất cả nhóm dịch vụ</option>
          <option>Gói đăng tin</option>
        </select>
        <select aria-label="Lọc gói dịch vụ" value={pkg} onChange={(e) => setPkg(e.target.value)}>
          <option value="all">Tất cả gói</option>
          {rows.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Lọc trạng thái gói"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="all">Tất cả trạng thái gói</option>
          <option value="Đang bán">Đang bán</option>
        </select>
        <button
          onClick={() => {
            setPkg('all');
            setStatus('all');
          }}
        >
          <RotateCcw size={13} /> Xóa bộ lọc
        </button>
        <small>Giá hiện tại chỉ để tham chiếu; doanh số lấy từ snapshot đơn hàng.</small>
      </div>
      <div className="finance-kpis finance-kpis-five">
        <FinanceKpi
          label="Tổng doanh số"
          value={financeMoney(gross)}
          note="Đơn đã xác minh trong kỳ"
          icon={Wallet}
        />
        <FinanceKpi
          label="Số gói đã bán"
          value={orders}
          note="Mỗi Order ID tính một lần"
          icon={Package}
        />
        <FinanceKpi
          label="Giá trị đơn trung bình"
          value={orders ? financeMoney(gross / orders) : '—'}
          note="Trong phạm vi gói đang lọc"
          icon={Calculator}
        />
        <FinanceKpi
          label="Tăng trưởng doanh số"
          value={
            growth === null ? '—' : `${growth >= 0 ? '+' : '−'}${financePercent(Math.abs(growth))}`
          }
          note={growth === null ? 'Không có cơ sở so sánh' : 'So với kỳ trước'}
          icon={TrendingUp}
        />
        <FinanceKpi
          label="Số khách mua"
          value={current.buyers.length}
          note="User ID duy nhất, tính một lần"
          icon={Users}
        />
      </div>
      <div className="finance-analysis-grid">
        <FinanceCard
          title="Doanh số theo gói"
          description="So sánh doanh số và tỷ trọng giữa các gói trong kỳ"
        >
          <FinanceChart
            kind="bar"
            labels={filtered.map((p) => p.name)}
            values={filtered.map((p) => p.gross)}
          />
        </FinanceCard>
        <FinanceCard title="Quyền lợi đã sử dụng">
          <FinanceRows
            rows={[
              ['Tổng lượt đã cấp', `${granted} lượt`],
              ['Tổng lượt đã sử dụng', `${used} lượt`],
              ['Tổng lượt còn lại', `${granted - used} lượt`],
              ['Tỷ lệ sử dụng lượt', granted ? financePercent((used / granted) * 100) : '—'],
            ]}
          />
          <progress value={used} max={granted || 1} />
          <p className="finance-note">
            Không gồm 3 lượt miễn phí mặc định. Lượt đã dùng không được ghi nhận là doanh thu kế
            toán.
          </p>
        </FinanceCard>
      </div>
      <FinanceCard title="Phân tích chi tiết theo gói">
        <div className="finance-table-scroll">
          <table className="finance-data-table">
            <thead>
              <tr>
                {heads.map(([label, key]) => (
                  <th
                    key={key}
                    aria-sort={
                      sort.key === key
                        ? sort.direction === 1
                          ? 'ascending'
                          : 'descending'
                        : undefined
                    }
                  >
                    <button
                      onClick={() =>
                        setSort({ key, direction: sort.key === key ? -sort.direction : -1 })
                      }
                    >
                      {label}
                      {sort.key === key ? (sort.direction === 1 ? ' ⌃' : ' ⌄') : ''}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((p) => (
                <tr key={p.id}>
                  <td>{p.id}</td>
                  <td>
                    {p.name}
                    <small>
                      {p.credits} lượt · {p.term} ngày
                    </small>
                  </td>
                  <td>{financeMoney(p.price)}</td>
                  <td>{p.orders}</td>
                  <td>{financeMoney(p.gross)}</td>
                  <td>{financePercent(p.share)}</td>
                  <td>{p.buyers}</td>
                  <td>{p.buyers ? financePercent((p.repeat / p.buyers) * 100) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!sorted.length && <p className="finance-note">Không có gói phù hợp bộ lọc.</p>}
        </div>
      </FinanceCard>
      <p className="finance-footnote">
        Tỷ lệ mua lại tính trên khách đã có giao dịch trước lần mua trong kỳ; danh sách gói và giá
        đọc từ bảng giá hiện có, không thay đổi giá hay trạng thái mở bán.
      </p>
    </>
  );
}
