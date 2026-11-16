import { UserRound } from '@/components/ui/icons';
import type { RentalListingDetail } from '@dwell/types';
import { CostBreakdown } from '@/features/rentals/components/CostBreakdown';
import { formatMoney, formatRentalCost } from '@/lib/format';

export function RoomCosts({ room }: { room: RentalListingDetail }) {
  const isCommercial =
    room.typeLabel === 'Mặt bằng' || room.property.propertyType === 'COMMERCIAL_SPACE';
  const unitPricePerSqm =
    room.areaSqm > 0 ? Math.round(room.basePriceMonthly / room.areaSqm) : null;

  return (
    <section id="chi-phi" className="detail-section">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h2 className="detail-title">
            {isCommercial ? 'Chi phí thuê mặt bằng' : 'Chi phí thuê nhà'}
          </h2>
          {isCommercial && unitPricePerSqm !== null && (
            <p className="mt-1 text-label font-medium text-navy">
              Đơn giá ước tính: ~{formatMoney(unitPricePerSqm)}/m²/tháng
            </p>
          )}
        </div>
        <p className="flex items-center gap-1.5 text-caption text-muted">
          <UserRound size={14} />
          Thông tin do người đăng cung cấp
        </p>
      </div>
      <div className="mt-2.5 rounded-xl border border-border px-3 pb-3.5 sm:mt-4 sm:px-5 sm:pb-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pt-3 pb-2.5 sm:pt-4 sm:pb-3">
          <p className="text-label font-medium text-ink">
            {isCommercial ? 'Giá thuê và các chi phí vận hành' : 'Các khoản phí và tiền cọc'}
          </p>
          <p className="text-caption text-muted">Đơn vị theo cách tính của người đăng</p>
        </div>
        <CostBreakdown listing={room} includeDeposit />
      </div>
      <div className="mt-3 grid gap-2.5 sm:mt-4 sm:grid-cols-[5fr_7fr] sm:gap-4">
        <div className="rounded-xl border border-border p-3 sm:p-4">
          <p className="text-label text-muted">{isCommercial ? 'Tiền cọc mặt bằng' : 'Tiền cọc'}</p>
          <p className="mt-1 text-[17px] font-semibold tabular-nums text-navy sm:text-xl">
            {formatRentalCost(room.depositAmount)}
          </p>
          <p className="mt-1.5 text-caption text-muted sm:mt-2">
            {isCommercial
              ? 'Khoản đặt cọc hợp đồng kinh doanh, trả một lần theo thỏa thuận.'
              : 'Khoản trả một lần, không cộng vào chi phí hằng tháng.'}
          </p>
        </div>
        <div className="rounded-xl border border-border p-3 sm:p-4">
          <h3 className="text-label text-muted">
            {isCommercial ? 'Điều kiện hoàn cọc & thanh lý' : 'Điều kiện hoàn cọc'}
          </h3>
          <p className="mt-1.5 text-label text-ink sm:mt-2">
            {room.depositReturnPolicy ??
              (isCommercial
                ? 'Thỏa thuận theo hợp đồng thuê mặt bằng.'
                : 'Người đăng chưa cung cấp điều kiện hoàn cọc.')}
          </p>
          <p className="mt-1.5 text-caption text-muted sm:mt-2">
            {isCommercial
              ? 'DWELL không giữ tiền cọc và không đại diện ký kết. Bạn nên đọc kỹ hợp đồng thuê mặt bằng trước khi giao dịch.'
              : 'DWELL không giữ tiền cọc và không xác nhận điều kiện này. Bạn nên đọc hợp đồng trước khi chuyển tiền.'}
          </p>
        </div>
      </div>
    </section>
  );
}
