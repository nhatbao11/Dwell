import type { RentalListingDetail } from '@dwell/types';

export function RoomFacts({ room }: { room: RentalListingDetail }) {
  const facts = [
    { label: 'Diện tích', value: `${room.areaSqm} m²` },
    { label: 'Loại hình', value: room.typeLabel },
    { label: 'Phòng ngủ', value: room.bedroomDescription ?? 'Chưa cung cấp' },
    { label: 'Nội thất', value: room.furnishingDescription ?? 'Chưa cung cấp' },
  ];
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-4">
      {facts.map((fact) => (
        <div key={fact.label} className="bg-white px-4 py-3.5">
          <dt className="text-label text-muted">{fact.label}</dt>
          <dd className="mt-1 text-base font-medium text-ink">{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}
