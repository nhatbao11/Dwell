import { Package } from '@/components/ui/icons';
import type { RentalListingDetail } from '@dwell/types';
import { getAmenity } from '@/features/rentals/config/amenities';

export function RoomAmenities({ room }: { room: RentalListingDetail }) {
  const isCommercial =
    room.typeLabel === 'Mặt bằng' || room.property.propertyType === 'COMMERCIAL_SPACE';
  const present = [...new Set([...room.amenities, ...room.additionalAmenities])];
  return (
    <section className="detail-section">
      <h2 className="detail-title">{isCommercial ? 'Đặc điểm & Hạ tầng mặt bằng' : 'Tiện ích'}</h2>
      {!present.length && !room.unavailableAmenities.length && (
        <p className="mt-3 text-label text-muted sm:mt-4">
          {isCommercial
            ? 'Chủ mặt bằng chưa liệt kê hạ tầng bổ sung.'
            : 'Người đăng chưa cung cấp tiện ích.'}
        </p>
      )}
      <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 sm:mt-4 sm:gap-x-6 sm:gap-y-2.5 xl:grid-cols-3">
        {present.map((key) => {
          const item = getAmenity(key) || { icon: Package, label: key };
          return (
            <li
              key={key}
              className="flex min-w-0 items-center gap-2 text-[13px] leading-5 text-ink sm:gap-2.5 sm:text-body"
            >
              <item.icon size={16} className="size-4 shrink-0 text-navy sm:size-[18px]" />
              <span className="truncate" title={item.label}>
                {item.label}
              </span>
            </li>
          );
        })}
        {room.unavailableAmenities.map((key) => {
          const item = getAmenity(key) || { icon: Package, label: key };
          const text = `Không ${item.label.toLocaleLowerCase('vi-VN')}`;
          return (
            <li
              key={key}
              className="flex min-w-0 items-center gap-2 text-[13px] leading-5 text-muted sm:gap-2.5 sm:text-body"
            >
              <item.icon size={16} className="size-4 shrink-0 sm:size-[18px]" />
              <span className="truncate" title={text}>
                {text}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
