import { Flag } from '@/components/ui/icons';
import { DialogAction } from '@/components/ui/DialogAction';

export function ReportListingButton({
  title,
  compact = false,
}: {
  title: string;
  roomId?: string;
  compact?: boolean;
}) {
  return (
    <DialogAction
      title="Báo cáo tin đăng"
      label={
        <>
          <Flag size={16} />
          <span>{compact ? 'Báo cáo' : 'Báo cáo tin đăng'}</span>
        </>
      }
      className="text-link px-2 py-2 text-label text-muted hover:text-error"
    >
      <p className="font-medium text-navy">{title}</p>
      <p className="mt-3 text-body text-muted">
        Chức năng gửi báo cáo tin đăng đang được hoàn thiện. Hiện Dwell chưa tiếp nhận báo cáo từ
        trang này.
      </p>
    </DialogAction>
  );
}
