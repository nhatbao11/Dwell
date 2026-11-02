import { DialogAction } from '@/components/ui/DialogAction';

export function PreviewAction({
  label,
  className,
  title = 'Dwell đang được hoàn thiện',
}: {
  label: string;
  className?: string;
  title?: string;
}) {
  return (
    <DialogAction label={label} title={title} className={className}>
      <span className="eyebrow">Cùng xây tổ ấm mới</span>
      <p className="mt-4 text-body leading-7 text-muted">
        Bạn đang trải nghiệm bản mẫu giao diện Dwell. Tính năng này sẽ có trong giai đoạn tiếp theo;
        hiện chưa tạo tài khoản, gửi tin đăng hay thu thập thông tin của bạn.
      </p>
    </DialogAction>
  );
}
