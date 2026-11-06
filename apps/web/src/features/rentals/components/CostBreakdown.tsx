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
  const formatNames = (names: string[]) =>
    new Intl.ListFormat('vi-VN', { style: 'long', type: 'conjunction' }).format(names);
  const included = formatNames([
    'tiền thuê',
    ...listing.fees
      .filter((fee) => fee.kind === 'FIXED')
      .map((fee) => fee.name.toLocaleLowerCase('vi-VN')),
  ]);
  const usage = formatNames(
    listing.fees
      .filter((fee) => fee.kind === 'USAGE')
      .map((fee) => fee.name.toLocaleLowerCase('vi-VN')),
  );
  const unknown = formatNames(
    listing.fees
      .filter((fee) => fee.kind === 'UNKNOWN')
      .map((fee) => fee.name.toLocaleLowerCase('vi-VN')),
  );
  return (
    <>
      <dl className="divide-y divide-border">
        {rows.map((row) => (
          <div key={row.name} className="flex items-start justify-between gap-3 py-3.5 sm:gap-4">
            <dt className="min-w-0">
              <p className="text-body text-ink">{row.name}</p>
              <p className="mt-1 text-label text-muted">
                {row.kind === 'UNKNOWN'
                  ? 'Người đăng chưa cung cấp'
                  : row.kind === 'USAGE'
                    ? 'Theo lượng sử dụng'
                    : `Theo mức phí đã khai báo (${row.unit})`}
              </p>
            </dt>
            <dd className="max-w-[60%] shrink-0 text-right">
              <p className="whitespace-nowrap text-[13px] font-medium tabular-nums text-ink sm:text-body">
                {row.amount === null
                  ? 'Chưa cung cấp'
                  : `${formatMoney(row.amount)}${row.kind === 'USAGE' ? `/${row.unit.replace(/^(?:đ|₫|VND)\s*\/?\s*/i, '')}` : ''}`}
              </p>
              <span
                className={`mt-1.5 inline-block whitespace-nowrap rounded px-2 py-0.5 text-caption ${row.kind === 'FIXED' ? 'bg-info-soft text-info' : row.kind === 'USAGE' ? 'bg-warning-soft text-warning' : 'border border-dashed border-border text-muted'}`}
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
          <div className="max-w-[60%] shrink-0 text-right">
            <p className="whitespace-nowrap text-[13px] font-medium tabular-nums text-ink sm:text-body">
              {formatMoney(listing.depositAmount)}
            </p>
            <span className="mt-1.5 inline-block rounded bg-surface px-2 py-0.5 text-caption text-muted">
              Một lần
            </span>
          </div>
        </div>
      )}
      <div className="mt-2 rounded-[10px] bg-canvas px-4 py-3.5" data-testid="known-cost-summary">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5">
          <p className="text-[13.5px] font-medium text-ink">Chi phí cố định đã biết</p>
          <p className="whitespace-nowrap text-[17px] font-semibold tabular-nums text-navy">
            {formatMoney(fixedMonthlyCost(listing))}/tháng
          </p>
        </div>
        <p className="mt-1.5 text-[12.5px] leading-[19px] text-muted">
          Đã cộng {included}.{listing.fixedCostBasis && ` ${listing.fixedCostBasis}.`}
          {usage && ` Chưa gồm ${usage} vì tính theo sử dụng.`}
          {unknown && ` Chưa gồm ${unknown} vì chưa có mức phí xác định.`} Tiền cọc không nằm trong
          con số này.
        </p>
      </div>
    </>
  );
}
