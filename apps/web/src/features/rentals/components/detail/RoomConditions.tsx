import type { RentalListingDetail } from '@dwell/types';
import { formatDate, formatRentalCost } from '@/lib/format';

export function RoomConditions({ room }: { room: RentalListingDetail }) {
  const isCommercial =
    room.typeLabel === 'Mặt bằng' || room.property.propertyType === 'COMMERCIAL_SPACE';

  const rows = isCommercial
    ? [
        [
          'Thời hạn thuê tối thiểu',
          room.minimumLeaseMonths == null ? 'Thỏa thuận' : `${room.minimumLeaseMonths} tháng`,
        ],
        [
          'Thời điểm bàn giao',
          room.availableFrom ? formatDate(room.availableFrom) : 'Có thể bàn giao ngay',
        ],
        [
          'Tiền cọc mặt bằng',
          room.depositAmount == null ? 'Thỏa thuận' : formatRentalCost(room.depositAmount),
        ],
        ...(room.paymentTerms ? [['Kỳ thanh toán', room.paymentTerms]] : []),
        ...(room.depositReturnPolicy
          ? [['Điều kiện hoàn cọc', room.depositReturnPolicy]]
          : [['Điều kiện hoàn cọc', 'Theo thỏa thuận hai bên trong hợp đồng']]),
      ]
    : [
        [
          'Thời hạn thuê tối thiểu',
          room.minimumLeaseMonths == null ? 'Thỏa thuận' : `${room.minimumLeaseMonths} tháng`,
        ],
        ['Số người ở tối đa', `${room.maxTenants} người`],
        ['Tình trạng nội thất', room.furnishingDescription || 'Chưa cung cấp'],
        [
          'Ngày có thể vào ở',
          room.availableFrom ? formatDate(room.availableFrom) : 'Chưa cung cấp',
        ],
        ['Kỳ thanh toán', room.paymentTerms || 'Chưa cung cấp'],
        [
          'Khách nước ngoài',
          room.foreignTenantsAllowed == null
            ? 'Chưa có thông tin'
            : room.foreignTenantsAllowed
              ? 'Được thuê'
              : 'Không nhận',
        ],
      ];

  const hasRules = room.houseRules.length > 0;

  return (
    <section className="detail-section">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="detail-title">
          {isCommercial ? 'Điều kiện thuê & Bàn giao mặt bằng' : 'Điều kiện thuê'}
        </h2>
        <p className="text-caption text-muted">
          Do người đăng cung cấp · cập nhật {formatDate(room.updatedAt)}
        </p>
      </div>
      <dl className="mt-3 grid gap-x-8 border-t border-border sm:mt-5 sm:grid-cols-2 sm:gap-x-10">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex items-baseline justify-between gap-3 border-b border-border py-2.5 sm:gap-4 sm:py-3.5"
          >
            <dt className="text-label text-muted">{label}</dt>
            <dd
              className={`max-w-[58%] text-right text-label font-medium ${value.startsWith('Chưa') ? 'text-muted' : 'text-ink'}`}
            >
              {value}
            </dd>
          </div>
        ))}
        {(!isCommercial || hasRules) && (
          <div
            data-testid="room-house-rules"
            className="flex flex-col gap-1.5 border-b border-border py-2.5 sm:col-span-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6 sm:py-3.5"
          >
            <dt className="shrink-0 text-label text-muted">
              {isCommercial ? 'Lưu ý từ chủ mặt bằng' : 'Yêu cầu khác của chủ nhà'}
            </dt>
            <dd className="whitespace-pre-line text-label font-medium text-ink sm:text-right">
              {hasRules ? room.houseRules.join('; ') : 'Chưa cung cấp'}
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}
