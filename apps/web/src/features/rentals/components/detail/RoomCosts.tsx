import { UserRound } from '@/components/ui/icons';
import type { RentalListingDetail } from '@dwell/types';
import { CostBreakdown } from '@/features/rentals/components/CostBreakdown';
import { formatRentalCost } from '@/lib/format';

export function RoomCosts({ room }: { room: RentalListingDetail }) {
  return (
    <section id="chi-phi" className="detail-section">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <h2 className="detail-title">Chi phí thuê nhà</h2>
        <p className="flex items-center gap-1.5 text-caption text-muted">
          <UserRound size={14} />
          Thông tin do người đăng cung cấp
        </p>
      </div>
      <div className="mt-2.5 rounded-xl border border-border px-3 pb-3.5 sm:mt-4 sm:px-5 sm:pb-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pt-3 pb-2.5 sm:pt-4 sm:pb-3">
          <p className="text-label font-medium text-ink">Các khoản phí và tiền cọc</p>
          <p className="text-caption text-muted">Đơn vị theo cách tính của người đăng</p>
        </div>
        <CostBreakdown listing={room} includeDeposit />
      </div>
      <div className="mt-3 grid gap-2.5 sm:mt-4 sm:grid-cols-[5fr_7fr] sm:gap-4">
        <div className="rounded-xl border border-border p-3 sm:p-4">
          <p className="text-label text-muted">Tiền cọc</p>
          <p className="mt-1 text-[17px] font-semibold tabular-nums text-navy sm:text-xl">
            {formatRentalCost(room.depositAmount)}
          </p>
          <p className="mt-1.5 text-caption text-muted sm:mt-2">
            Khoản trả một lần, không cộng vào chi phí hằng tháng.
          </p>
        </div>
        <div className="rounded-xl border border-border p-3 sm:p-4">
          <h3 className="text-label text-muted">Điều kiện hoàn cọc</h3>
          <p className="mt-1.5 text-label text-ink sm:mt-2">
            {room.depositReturnPolicy ?? 'Người đăng chưa cung cấp điều kiện hoàn cọc.'}
          </p>
          <p className="mt-1.5 text-caption text-muted sm:mt-2">
            DWELL không giữ tiền cọc và không xác nhận điều kiện này. Bạn nên đọc hợp đồng trước khi
            chuyển tiền.
          </p>
        </div>
      </div>
    </section>
  );
}
