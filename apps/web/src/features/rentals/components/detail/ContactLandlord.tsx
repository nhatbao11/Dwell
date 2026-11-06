import { MessageSquare } from '@/components/ui/icons';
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
      className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-navy px-4 py-3 text-body font-semibold text-white transition-colors hover:bg-primary-hover"
    >
      <p className="font-medium text-navy">{room.title}</p>
      <p className="mt-3 text-body text-muted">
        Dwell chưa hỗ trợ nhắn tin trực tiếp hoặc hiển thị đầy đủ số điện thoại từ tin đăng này.
        Chức năng liên hệ đang được hoàn thiện.
      </p>
    </DialogAction>
  );
}
