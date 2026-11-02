import type { RentalListingDetail } from '@dwell/types';
import { formatDate } from '@/lib/format';

export function RoomConditions({ room }: { room: RentalListingDetail }) {
  const rows = [
    ['Thời hạn thuê tối thiểu', `${room.minimumLeaseMonths} tháng`],
    ['Số người ở tối đa', `${room.maxTenants} người`],
    ['Tình trạng nội thất', room.furnishingDescription ?? 'Chưa cung cấp'],
    ['Ngày có thể vào ở', room.availableFrom ? formatDate(room.availableFrom) : 'Chưa cung cấp'],
    ['Kỳ thanh toán', room.paymentTerms ?? 'Chưa cung cấp'],
    [
      'Khách nước ngoài',
      room.foreignTenantsAllowed === null
        ? 'Chưa có thông tin'
        : room.foreignTenantsAllowed
          ? 'Được thuê'
          : 'Không nhận',
    ],
    [
      'Yêu cầu khác của chủ nhà',
      room.houseRules.length ? room.houseRules.join('; ') : 'Chưa cung cấp',
    ],
  ];
  return (
    <section className="detail-section">
      <h2 className="detail-title">Điều kiện thuê</h2>
      <p className="mt-2 text-caption text-muted">
        Do người đăng cung cấp · cập nhật {formatDate(room.updatedAt)}
      </p>
      <dl className="mt-4 divide-y divide-border border-y border-border">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="grid gap-1 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] sm:gap-5"
          >
            <dt className="text-label text-muted">{label}</dt>
            <dd className="text-body text-ink">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
