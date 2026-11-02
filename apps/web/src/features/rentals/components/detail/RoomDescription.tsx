import type { RentalListingDetail } from '@dwell/types';

export function RoomDescription({ room }: { room: RentalListingDetail }) {
  return (
    <section className="detail-section">
      <h2 className="detail-title">Mô tả</h2>
      <div className="mt-4 space-y-4 text-body leading-relaxed text-ink/85">
        {room.description.length ? (
          room.description.map((text) => <p key={text}>{text}</p>)
        ) : (
          <p className="text-muted">Người đăng chưa cung cấp mô tả chi tiết cho tin mẫu này.</p>
        )}
      </div>
      <p className="mt-4 text-caption text-muted">
        Phần mô tả do người đăng viết. DWELL không kiểm tra tình trạng thực tế của căn nhà. Nội dung
        đang xem là dữ liệu minh họa.
      </p>
    </section>
  );
}
