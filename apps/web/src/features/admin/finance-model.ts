import type { FinancePreviewData, FinanceSession } from './finance-types';
export const FINANCE_DAY = 86400000;
export const FINANCE_PERIODS = [
  ['today', 'Hôm nay'],
  ['yesterday', 'Hôm qua'],
  ['7', '7 ngày gần nhất'],
  ['30', '30 ngày gần nhất'],
  ['month', 'Tháng này'],
  ['lastMonth', 'Tháng trước'],
  ['year', 'Năm nay'],
  ['custom', 'Tùy chỉnh'],
] as const;
export const FINANCE_REPORTS = {
  sales: 'Báo cáo doanh số theo ngày',
  package: 'Báo cáo doanh số theo gói',
  orders: 'Báo cáo đơn hàng',
  customers: 'Báo cáo khách hàng tổng hợp',
  recon: 'Báo cáo đối soát',
  searches: 'Báo cáo hành vi tìm kiếm người dùng',
};
export type FinanceReport = keyof typeof FINANCE_REPORTS;
export const financeMoney = (value: number) => `${Math.round(value).toLocaleString('vi-VN')} đ`;
export const financePercent = (value: number) =>
  `${(Math.round(value * 10) / 10).toLocaleString('vi-VN')}%`;
const vnDate = (value: number) => new Date(value + 7 * 3600000);
const midnight = (y: number, m: number, d: number) => Date.UTC(y, m, d) - 7 * 3600000;
export function financeRange(snapshot: string, period: string, from: string, to: string) {
  const now = Date.parse(snapshot),
    date = vnDate(now),
    y = date.getUTCFullYear(),
    m = date.getUTCMonth(),
    d = date.getUTCDate();
  const today = midnight(y, m, d);
  let start = today - 29 * FINANCE_DAY,
    end = now,
    previousStart = today - 59 * FINANCE_DAY,
    previousEnd = today - 29 * FINANCE_DAY - 1;
  if (period === 'today') {
    start = today;
    previousStart = today - FINANCE_DAY;
    previousEnd = now - FINANCE_DAY;
  }
  if (period === 'yesterday') {
    start = today - FINANCE_DAY;
    end = today - 1;
    previousStart = start - FINANCE_DAY;
    previousEnd = start - 1;
  }
  if (period === '7') {
    start = today - 6 * FINANCE_DAY;
    previousStart = today - 13 * FINANCE_DAY;
    previousEnd = start - 1;
  }
  if (period === 'month') {
    start = midnight(y, m, 1);
    previousStart = midnight(y, m - 1, 1);
    previousEnd = start - 1;
  }
  if (period === 'lastMonth') {
    start = midnight(y, m - 1, 1);
    end = midnight(y, m, 1) - 1;
    previousStart = midnight(y, m - 2, 1);
    previousEnd = start - 1;
  }
  if (period === 'year') {
    start = midnight(y, 0, 1);
    previousStart = midnight(y - 1, 0, 1);
    previousEnd = start - 1;
  }
  if (period === 'custom') {
    start = Date.parse(`${from}T00:00:00+07:00`);
    end = Date.parse(`${to}T23:59:59.999+07:00`);
    previousStart = start - (end - start + 1);
    previousEnd = start - 1;
  }
  return {
    start,
    end,
    previousStart,
    previousEnd,
    valid:
      Number.isFinite(start) &&
      Number.isFinite(end) &&
      start <= end &&
      end - start < 366 * FINANCE_DAY,
  };
}
export type FinanceRange = ReturnType<typeof financeRange>;
export function summarizeFinance(sessions: FinanceSession[], start: number, end: number) {
  const list = sessions.filter((s) => Date.parse(s.at) >= start && Date.parse(s.at) <= end);
  const paid = list.filter((s) => s.payStatus === 'Đã thanh toán');
  const gross = paid.reduce((t, s) => t + (s.verified ?? 0), 0),
    refunds = paid.reduce((t, s) => t + s.refund, 0);
  const orders = new Set(paid.map((s) => s.order)).size,
    buyers = [...new Set(paid.map((s) => s.userId))];
  return {
    list,
    paid,
    gross,
    refunds,
    orders,
    buyers,
    aov: orders ? gross / orders : 0,
    net: gross - refunds,
  };
}
export type FinanceSummary = ReturnType<typeof summarizeFinance>;
export function financePackages(data: FinancePreviewData, summary: FinanceSummary) {
  return data.packages
    .map((pkg) => {
      const list = summary.paid.filter((s) => s.pkg.id === pkg.id),
        buyers = new Set(list.map((s) => s.userId)).size;
      const gross = list.reduce((t, s) => t + (s.verified ?? 0), 0);
      // The supplied design uses a deterministic estimate for per-package repeat buyers.
      const repeat = buyers
        ? Math.min(buyers, Math.round(buyers * (0.22 + (pkg.credits % 3) * 0.06)))
        : 0;
      return {
        ...pkg,
        orders: list.length,
        buyers,
        gross,
        repeat,
        share: summary.gross ? (gross / summary.gross) * 100 : 0,
        aov: list.length ? gross / list.length : 0,
        granted: list.reduce((t, s) => t + s.pkg.credits, 0),
        used: list.reduce((t, s) => t + s.used, 0),
      };
    })
    .sort((a, b) => b.gross - a.gross);
}
export type FinancePackageRow = ReturnType<typeof financePackages>[number];
export function financeBuckets(range: FinanceRange, sessions: FinanceSession[]) {
  if (!range.valid) return [];
  const date = vnDate(range.start),
    startDay = midnight(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const spans: { start: number; end: number; label: string }[] = [];
  const spanDays = Math.ceil((range.end - range.start) / FINANCE_DAY);
  if (spanDays <= 2)
    for (let h = 0; h < 24; h++)
      spans.push({
        start: startDay + h * 3600000,
        end: startDay + (h + 1) * 3600000 - 1,
        label: `${String(h).padStart(2, '0')}:00`,
      });
  else if (spanDays <= 45)
    for (let at = startDay; at <= range.end; at += FINANCE_DAY) {
      const d = vnDate(at);
      spans.push({
        start: at,
        end: at + FINANCE_DAY - 1,
        label: `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`,
      });
    }
  else {
    let at = midnight(date.getUTCFullYear(), date.getUTCMonth(), 1);
    while (at <= range.end) {
      const d = vnDate(at),
        next = midnight(d.getUTCFullYear(), d.getUTCMonth() + 1, 1);
      spans.push({
        start: at,
        end: next - 1,
        label: `T${d.getUTCMonth() + 1}/${d.getUTCFullYear()}`,
      });
      at = next;
    }
  }
  const offset = range.previousStart - range.start;
  return spans.map((b) => ({
    ...b,
    value: summarizeFinance(sessions, b.start, b.end).gross,
    previous: summarizeFinance(sessions, b.start + offset, b.end + offset).gross,
  }));
}
