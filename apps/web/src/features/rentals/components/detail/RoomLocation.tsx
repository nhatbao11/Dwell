import Image from 'next/image';
import { MapPin } from '@/components/ui/icons';
import type { RentalListingDetail } from '@dwell/types';

export function RoomLocation({ room }: { room: RentalListingDetail }) {
  return (
    <section className="detail-section">
      <h2 className="detail-title">Khu vực</h2>
      <p className="mt-3 flex items-start gap-2 text-body text-ink/85">
        <MapPin size={17} className="mt-1 shrink-0 text-muted" />
        <span>
          {room.property.ward}, {room.property.district}, {room.property.province}
        </span>
      </p>
      {room.areaImage ? (
        <>
          <div className="relative mt-4 aspect-[16/7] overflow-hidden rounded-xl bg-surface">
            <Image
              unoptimized
              src={room.areaImage.src}
              alt={room.areaImage.alt}
              fill
              sizes="(max-width: 1023px) 100vw, 750px"
              className="object-cover"
            />
          </div>
          <p className="mt-2 text-caption text-muted">
            Ảnh minh họa: {room.areaImage.credit}. Đây là ảnh hẻm, không phải ảnh vệ tinh hay bản
            đồ.
          </p>
        </>
      ) : (
        <div className="mt-4 flex min-h-32 items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-surface px-5 text-label text-muted">
          <MapPin size={22} />
          Chưa có ảnh khu vực hoặc bản đồ cho tin mẫu này.
        </div>
      )}
      <p className="mt-3 text-label text-muted">
        Số nhà và địa chỉ chính xác được chủ nhà cung cấp khi bạn liên hệ. DWELL không hiển thị địa
        chỉ đầy đủ trên trang công khai.
      </p>
    </section>
  );
}
