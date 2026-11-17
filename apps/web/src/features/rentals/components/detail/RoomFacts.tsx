import type { RentalListingDetail } from '@dwell/types';
import { formatDate } from '@/lib/format';

export function RoomFacts({ room }: { room: RentalListingDetail }) {
  const isCommercial =
    room.typeLabel === 'Mặt bằng' || room.property.propertyType === 'COMMERCIAL_SPACE';

  const facts = isCommercial
    ? [
        { label: 'Diện tích', value: `${room.areaSqm} m²` },
        { label: 'Loại hình', value: room.typeLabel || 'Mặt bằng' },
        {
          label: 'Thời hạn thuê tối thiểu',
          value: room.minimumLeaseMonths ? `${room.minimumLeaseMonths} tháng` : 'Thỏa thuận',
        },
        {
          label: 'Thời điểm bàn giao',
          value: room.availableFrom ? formatDate(room.availableFrom) : 'Có thể bàn giao ngay',
        },
      ]
    : [
        { label: 'Diện tích', value: `${room.areaSqm} m²` },
        { label: 'Loại hình', value: room.typeLabel },
        {
          label: 'Số người ở tối đa',
          value:
            typeof room.maxTenants === 'number' && room.maxTenants > 0
              ? `${room.maxTenants} người`
              : 'Chưa cung cấp',
        },
        { label: 'Nội thất', value: room.furnishingDescription ?? 'Chưa cung cấp' },
      ];

  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-4">
      {facts.map((fact) => (
        <div key={fact.label} className="min-w-0 bg-white px-3 py-2.5 sm:px-4 sm:py-3.5">
          <dt className="text-[11.5px] text-muted sm:text-label">{fact.label}</dt>
          <dd className="mt-0.5 break-words text-[13.5px] font-medium text-ink sm:mt-1 sm:text-base">
            {fact.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
