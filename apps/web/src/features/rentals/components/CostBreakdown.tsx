import type { RentalListing } from '@dwell/types';
import { formatListingPrice, formatMoney, formatRentalCost } from '@/lib/format';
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
    ...(listing.basePriceMonthly === null ? [] : ['tiền thuê']),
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
          <div
            key={row.name}
            className="flex items-start justify-between gap-2.5 py-2.5 sm:gap-4 sm:py-3.5"
          >
            <dt className="min-w-0">
              <p className="text-[13px] font-medium text-ink sm:text-body sm:font-normal">
                {row.name}
              </p>
              {row.amount !== 0 && (
                <p className="mt-0.5 text-[11.5px] text-muted sm:mt-1 sm:text-label">
                  {row.kind === 'UNKNOWN'
                    ? 'Người đăng chưa cung cấp'
                    : row.kind === 'USAGE'
                      ? 'Theo lượng sử dụng'
                      : `Theo mức phí đã khai báo (${row.unit})`}
                </p>
              )}
            </dt>
            <dd className="max-w-[58%] shrink-0 text-right sm:max-w-[60%]">
              <p className="break-words text-[12.5px] font-medium tabular-nums text-ink sm:whitespace-nowrap sm:text-body">
                {row.amount === null
                  ? row.name === 'Tiền thuê'
                    ? formatListingPrice(listing)
                    : 'Chưa cung cấp'
                  : formatRentalCost(
                      row.amount,
                      row.kind === 'USAGE'
                        ? `/${row.unit.replace(/^(?:đ|₫|VND)\s*\/?\s*/i, '')}`
                        : '',
                    )}
              </p>
              {row.amount !== 0 && (
                <span
                  className={`mt-1 inline-block whitespace-nowrap rounded px-1.5 py-0.5 text-caption sm:mt-1.5 sm:px-2 ${row.kind === 'FIXED' ? 'bg-info-soft text-info' : row.kind === 'USAGE' ? 'bg-warning-soft text-warning' : 'border border-dashed border-border text-muted'}`}
                >
                  {row.name === 'Tiền thuê' && listing.basePriceMonthly === null
                    ? 'Thương lượng'
                    : row.kind === 'FIXED'
                      ? 'Cố định'
                      : row.kind === 'USAGE'
                        ? 'Theo sử dụng'
                        : 'Chưa cung cấp'}
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
      {includeDeposit && (
        <div className="flex items-start justify-between gap-2.5 border-t border-border py-3 sm:gap-3 sm:py-4">
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-ink sm:text-body sm:font-normal">Tiền cọc</p>
            <p className="mt-0.5 text-[11.5px] text-muted sm:mt-1 sm:text-label">
              Trả một lần khi ký hợp đồng, không cộng vào chi phí hằng tháng
            </p>
          </div>
          <div className="max-w-[60%] shrink-0 text-right">
            <p className="whitespace-nowrap text-[12.5px] font-medium tabular-nums text-ink sm:text-body">
              {formatRentalCost(listing.depositAmount)}
            </p>
            {listing.depositAmount !== 0 && (
              <span className="mt-1 inline-block rounded bg-surface px-1.5 py-0.5 text-caption text-muted sm:mt-1.5 sm:px-2">
                Một lần
              </span>
            )}
          </div>
        </div>
      )}
      <div
        className="mt-2 rounded-[10px] bg-canvas px-3 py-2.5 sm:px-4 sm:py-3.5"
        data-testid="known-cost-summary"
      >
        <div className="flex items-baseline justify-between gap-2 whitespace-nowrap">
          <p className="text-[12.5px] font-medium text-ink sm:text-[13.5px]">
            Chi phí cố định đã biết
          </p>
          <p className="shrink-0 whitespace-nowrap text-[15px] font-semibold tabular-nums text-navy sm:text-[17px]">
            {formatMoney(fixedMonthlyCost(listing))}/tháng
          </p>
        </div>
        <p className="mt-1 text-[11.5px] leading-[17px] text-muted sm:mt-1.5 sm:text-[12.5px] sm:leading-[19px]">
          {listing.basePriceMonthly === null
            ? 'Chưa xác định tổng vì giá thuê cần trao đổi.'
            : `Đã cộng ${included}.`}
          {listing.fixedCostBasis && ` ${listing.fixedCostBasis}.`}
          {usage && ` Chưa gồm ${usage} vì tính theo sử dụng.`}
          {unknown && ` Chưa gồm ${unknown} vì chưa có mức phí xác định.`} Tiền cọc không nằm trong
          con số này.
        </p>
      </div>
    </>
  );
}
