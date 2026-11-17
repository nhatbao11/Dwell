import type { RentalListingDetail } from '@dwell/types';

export function RoomDescription({ room }: { room: RentalListingDetail }) {
  return (
    <section className="detail-section">
      <h2 className="detail-title">Mô tả</h2>
      <div className="mt-2.5 whitespace-pre-line space-y-2.5 text-[13px] leading-[1.6] text-ink sm:mt-4 sm:space-y-4 sm:text-body sm:leading-relaxed">
        {room.description.length ? (
          room.description.map((text) => <p key={text}>{text}</p>)
        ) : (
          <p className="text-muted">Người đăng chưa cung cấp mô tả chi tiết cho tin này.</p>
        )}
      </div>
      <p className="mt-3 text-caption text-muted sm:mt-4">
        Phần mô tả do người đăng viết. DWELL không kiểm tra tình trạng thực tế của căn nhà.
      </p>
    </section>
  );
}
