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
        Tính năng này đang được phát triển và sẽ sớm ra mắt trong phiên bản tiếp theo.
      </p>
    </DialogAction>
  );
}
