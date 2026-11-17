import type { RentalListingDetail } from '@dwell/types';
import { formatDate } from '@/lib/format';

export function RoomConditions({ room }: { room: RentalListingDetail }) {
  const isCommercial =
    room.typeLabel === 'Mặt bằng' || room.property.propertyType === 'COMMERCIAL_SPACE';

  const rows: [string, string][] = isCommercial
    ? [
        [
          'Thời hạn thuê tối thiểu',
          room.minimumLeaseMonths == null ? 'Thỏa thuận' : `${room.minimumLeaseMonths} tháng`,
        ],
        [
          'Ngày có thể bàn giao',
          room.availableFrom ? formatDate(room.availableFrom) : 'Có thể bàn giao ngay',
        ],
        ...(room.paymentTerms && room.paymentTerms !== 'Chưa cung cấp'
          ? ([['Kỳ thanh toán', room.paymentTerms]] as [string, string][])
          : []),
      ]
    : [
        [
          'Thời hạn thuê tối thiểu',
          room.minimumLeaseMonths == null ? 'Thỏa thuận' : `${room.minimumLeaseMonths} tháng`,
        ],
        [
          'Số người ở tối đa',
          typeof room.maxTenants === 'number' && room.maxTenants > 0
            ? `${room.maxTenants} người`
            : 'Chưa cung cấp',
        ],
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

  return (
    <section className="detail-section">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="detail-title">Điều kiện thuê</h2>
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
        {(!isCommercial || room.houseRules.length > 0) && (
          <div
            data-testid="room-house-rules"
            className="flex flex-col gap-1.5 border-b border-border py-2.5 sm:col-span-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6 sm:py-3.5"
          >
            <dt className="shrink-0 text-label text-muted">Yêu cầu khác của chủ nhà</dt>
            <dd className="whitespace-pre-line text-label font-medium text-ink sm:text-right">
              {room.houseRules.length ? room.houseRules.join('; ') : 'Chưa cung cấp'}
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}
