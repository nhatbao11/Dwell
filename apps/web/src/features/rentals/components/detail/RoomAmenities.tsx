import { Package } from '@/components/ui/icons';
import type { RentalListingDetail } from '@dwell/types';
import { getAmenity } from '@/features/rentals/config/amenities';

export function RoomAmenities({ room }: { room: RentalListingDetail }) {
  const present = [...new Set([...room.amenities, ...room.additionalAmenities])];
  return (
    <section className="detail-section">
      <h2 className="detail-title">Tiện ích</h2>
      {!present.length && !room.unavailableAmenities.length && (
        <p className="mt-4 text-label text-muted">Người đăng chưa cung cấp tiện ích.</p>
      )}
      <ul className="mt-4 grid gap-x-6 gap-y-2.5 sm:grid-cols-2 xl:grid-cols-[repeat(3,max-content)] xl:justify-between">
        {present.map((key) => {
          const item = getAmenity(key) || { icon: Package, label: key };
          return (
            <li
              key={key}
              className="flex items-center gap-2.5 whitespace-nowrap text-body text-ink"
            >
              <item.icon size={19} className="shrink-0 text-navy" />
              {item.label}
            </li>
          );
        })}
        {room.unavailableAmenities.map((key) => {
          const item = getAmenity(key) || { icon: Package, label: key };
          return (
            <li
              key={key}
              className="flex items-center gap-2.5 whitespace-nowrap text-body text-muted"
            >
              <item.icon size={19} className="shrink-0" />
              Không {item.label.toLocaleLowerCase('vi-VN')}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
