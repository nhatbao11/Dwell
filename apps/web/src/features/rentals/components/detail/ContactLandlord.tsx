import { MessageSquare, UserRound } from 'lucide-react';
import type { RentalListingDetail } from '@dwell/types';
import { DialogAction } from '@/components/ui/DialogAction';

export function ContactLandlord({
  room,
  compact = false,
}: {
  room: RentalListingDetail;
  compact?: boolean;
}) {
  return (
    <DialogAction
      title="Liên hệ chủ nhà"
      label={
        <>
          <MessageSquare size={18} />
          {compact ? 'Liên hệ' : 'Liên hệ chủ nhà'}
        </>
      }
      className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-navy px-4 py-3 text-body font-semibold text-white transition-colors hover:bg-[#24426e]"
    >
      <div className="flex items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-surface text-navy">
          <UserRound size={24} />
        </span>
        <div>
          <p className="font-medium text-navy">
            {room.advertiser?.displayName ?? 'Người đăng tin'}
          </p>
          <p className="text-label text-muted">{room.title}</p>
        </div>
      </div>
      <p className="mt-5 text-body text-muted">
        Đây là tin đăng mẫu. Tính năng hội thoại và hiển thị số liên hệ đầy đủ sẽ có khi Dwell kết
        nối backend.
      </p>
      <p className="mt-3 text-body text-muted">
        Hiện chưa gửi tin nhắn, tạo lịch hẹn hay cung cấp số điện thoại thật.
      </p>
      <div className="mt-5 rounded-lg bg-surface p-4">
        <h3 className="text-body font-medium text-navy">Những điều bạn có thể hỏi khi xem nhà</h3>
        <ul className="mt-2 list-inside list-disc space-y-2 text-label text-muted">
          <li>Tiền thuê đã bao gồm những khoản nào?</li>
          <li>Điều kiện hoàn cọc ghi trong hợp đồng ra sao?</li>
          <li>Ngày có thể xem phòng và vào ở là khi nào?</li>
        </ul>
      </div>
    </DialogAction>
  );
}
