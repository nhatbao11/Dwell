import type { RentalListing } from '@dwell/types';
import { formatMoney } from '@/lib/format';
import { fixedMonthlyCost } from '@/features/rentals/utils/costs';

export function CostBreakdown({
  listing,
  includeDeposit = false,
}: {
  listing: RentalListing;
  includeDeposit?: boolean;
}) {
  const rows = [
    { name: 'Tiền thuê', kind: 'FIXED' as const, amount: listing.basePriceMonthly, unit: 'tháng' },
    ...listing.fees,
  ];
  return (
    <>
      <dl className="mt-5 divide-y divide-border">
        {rows.map((row) => (
          <div key={row.name} className="flex items-center justify-between gap-3 py-3.5 sm:gap-4">
            <dt className="min-w-0">
              <p className="text-body text-ink">{row.name}</p>
              <p className="mt-1 text-label text-muted">
                {row.kind === 'UNKNOWN'
                  ? 'Người đăng chưa cung cấp'
                  : row.kind === 'USAGE'
                    ? 'Theo lượng sử dụng'
                    : `Mỗi ${row.unit}`}
              </p>
            </dt>
            <dd className="shrink-0 text-right">
              <p className="text-body font-medium text-ink">
                {row.amount === null
                  ? 'Chưa cung cấp'
                  : `${formatMoney(row.amount)}${row.kind === 'USAGE' ? `/${row.unit}` : ''}`}
              </p>
              <span
                className={`mt-1.5 inline-block rounded px-2 py-0.5 text-caption ${row.kind === 'FIXED' ? 'bg-info-soft text-info' : row.kind === 'USAGE' ? 'bg-warning-soft text-warning' : 'border border-dashed border-border text-muted'}`}
              >
                {row.kind === 'FIXED'
                  ? 'Cố định'
                  : row.kind === 'USAGE'
                    ? 'Theo sử dụng'
                    : 'Chưa cung cấp'}
              </span>
            </dd>
          </div>
        ))}
      </dl>
      {includeDeposit && (
        <div className="flex items-start justify-between gap-3 border-t border-border py-4">
          <div className="min-w-0">
            <p className="text-body text-ink">Tiền cọc</p>
            <p className="mt-1 text-label text-muted">
              Trả một lần khi ký hợp đồng, không cộng vào chi phí hằng tháng
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-body font-medium text-ink">{formatMoney(listing.depositAmount)}</p>
            <span className="mt-1.5 inline-block rounded bg-surface px-2 py-0.5 text-caption text-muted">
              Một lần
            </span>
          </div>
        </div>
      )}
      <div className="mt-4 rounded-xl bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-body font-medium text-ink">Chi phí cố định đã biết</p>
          <p className="text-lg font-semibold text-navy">
            {formatMoney(fixedMonthlyCost(listing))}
            <span className="text-label font-normal">/tháng</span>
          </p>
        </div>
        {listing.fixedCostBasis && (
          <p className="mt-2 text-label text-muted">{listing.fixedCostBasis}.</p>
        )}
        <p className="mt-2 text-label leading-5 text-muted">
          {listing.costNote}. Tiền cọc {formatMoney(listing.depositAmount)} được tính riêng.
        </p>
      </div>
    </>
  );
}
