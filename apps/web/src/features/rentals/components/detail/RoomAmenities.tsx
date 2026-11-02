import { Minus } from 'lucide-react';
import type { RentalListingDetail } from '@dwell/types';
import { getAmenity } from '@/features/rentals/config/amenities';

export function RoomAmenities({ room }: { room: RentalListingDetail }) {
  const present = [...new Set([...room.amenities, ...room.additionalAmenities])];
  return (
    <section className="detail-section">
      <h2 className="detail-title">Tiện ích</h2>
      <ul className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
        {present.map((key) => {
          const item = getAmenity(key);
          return item ? (
            <li key={key} className="flex items-center gap-2.5 text-body text-ink/85">
              <item.icon size={19} strokeWidth={1.6} className="shrink-0 text-muted" />
              {item.label}
            </li>
          ) : null;
        })}
        {room.unavailableAmenities.map((key) => (
          <li key={key} className="flex items-center gap-2.5 text-body text-muted">
            <Minus size={19} className="shrink-0" />
            Không {getAmenity(key)?.label.toLocaleLowerCase('vi-VN') ?? key}
          </li>
        ))}
      </ul>
    </section>
  );
}
