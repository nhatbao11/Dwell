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
      <p className="font-semibold text-navy">{title}</p>
      <p className="mt-2 text-sm text-muted">
        Nếu phát hiện tin đăng có thông tin sai lệch, giá ảo hoặc vi phạm quy định, vui lòng gửi
        phản hồi để Dwell kiểm tra và xử lý.
      </p>
    </DialogAction>
  );
}
