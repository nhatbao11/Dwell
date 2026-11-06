import { UserRound } from '@/components/ui/icons';
import type { RentalListingDetail } from '@dwell/types';
import { CostBreakdown } from '@/features/rentals/components/CostBreakdown';
import { formatMoney } from '@/lib/format';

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
      <div className="mt-4 rounded-xl border border-border px-4 pb-5 sm:px-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pt-4 pb-3">
          <p className="text-label font-medium text-ink">Các khoản phí và tiền cọc</p>
          <p className="text-caption text-muted">Đơn vị theo cách tính của người đăng</p>
        </div>
        <CostBreakdown listing={room} includeDeposit />
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-[5fr_7fr]">
        <div className="rounded-xl border border-border p-4">
          <p className="text-label text-muted">Tiền cọc</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-navy">
            {formatMoney(room.depositAmount)}
          </p>
          <p className="mt-2 text-caption text-muted">
            Khoản trả một lần, không cộng vào chi phí hằng tháng.
          </p>
        </div>
        <div className="rounded-xl border border-border p-4">
          <h3 className="text-label text-muted">Điều kiện hoàn cọc</h3>
          <p className="mt-2 text-label text-ink">
            {room.depositReturnPolicy ?? 'Người đăng chưa cung cấp điều kiện hoàn cọc.'}
          </p>
          <p className="mt-2 text-caption text-muted">
            DWELL không giữ tiền cọc và không xác nhận điều kiện này. Bạn nên đọc hợp đồng trước khi
            chuyển tiền.
          </p>
        </div>
      </div>
    </section>
  );
}
