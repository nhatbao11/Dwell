import { fullPublicLocationLabel } from '@/lib/location-label';
import Image from 'next/image';
import { MapPin } from '@/components/ui/icons';
import type { RentalListingDetail } from '@dwell/types';

export function RoomLocation({ room }: { room: RentalListingDetail }) {
  return (
    <section className="detail-section">
      <h2 className="detail-title">Địa chỉ</h2>
      <div
        className={`mt-2.5 overflow-hidden rounded-xl border border-border sm:mt-4 ${room.areaImage ? 'sm:grid sm:grid-cols-[42%_1fr]' : ''}`}
      >
        {room.areaImage && (
          <div className="relative aspect-[16/9] bg-surface sm:aspect-auto sm:min-h-48">
            <Image
              unoptimized
              src={room.areaImage.src}
              alt={room.areaImage.alt}
              fill
              sizes="(max-width: 639px) 100vw, 320px"
              className="object-cover"
            />
          </div>
        )}
        <div className="p-3.5 sm:p-5">
          <div className="flex items-start gap-2">
            <MapPin size={16} className="mt-0.5 shrink-0 text-navy sm:mt-1 sm:size-[18px]" />
            <h3 className="text-[13.5px] font-medium text-ink sm:text-body">
              {fullPublicLocationLabel(room.property)}
            </h3>
          </div>
          <p className="mt-1.5 text-label text-muted sm:mt-2">
            {room.areaImage
              ? `Ảnh khu vực do ${room.areaImage.credit} cung cấp, không phải ảnh vệ tinh hay bản đồ.`
              : 'Tin đăng chưa có ảnh khu vực hoặc bản đồ công khai.'}
          </p>
          <p className="mt-3 border-t border-border pt-2.5 text-label text-ink sm:mt-4 sm:pt-3">
            {room.property.addressLine?.trim()
              ? 'Địa chỉ do người đăng cung cấp. Bạn nên xác nhận vị trí và đường đi với chủ nhà trước khi đến xem.'
              : 'Người đăng chưa cung cấp số nhà hoặc tên đường. Liên hệ chủ nhà để xác nhận địa chỉ cụ thể.'}
          </p>
        </div>
      </div>
    </section>
  );
}
