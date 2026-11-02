'use client';

import { useId, useState } from 'react';
import { CheckCircle2, Flag } from 'lucide-react';
import { DialogAction } from '@/components/ui/DialogAction';

export function ReportListingButton({
  title,
  compact = false,
}: {
  title: string;
  compact?: boolean;
}) {
  const [submitted, setSubmitted] = useState(false);
  const id = useId();
  return (
    <DialogAction
      title="Báo cáo tin đăng"
      label={
        <>
          <Flag size={16} />
          <span className={compact ? undefined : 'hidden sm:inline'}>
            {compact ? 'Báo cáo' : 'Báo cáo tin đăng'}
          </span>
          {!compact && <span className="sm:hidden">Báo cáo</span>}
        </>
      }
      className="text-link px-2 py-2 text-label text-muted hover:text-red-700"
    >
      {submitted ? (
        <div role="status">
          <CheckCircle2 size={28} className="text-navy" />
          <h3 className="mt-4 font-semibold text-navy">Đã ghi nhận trong bản mẫu</h3>
          <p className="mt-3 text-body text-muted">
            Báo cáo chưa được gửi đến Dwell. Giao diện hiện chưa kết nối hệ thống tiếp nhận.
          </p>
          <button type="button" onClick={() => setSubmitted(false)} className="button-outline mt-5">
            Quay lại biểu mẫu
          </button>
        </div>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(true);
          }}
        >
          <p className="text-body text-muted">
            Tin đang xem: <strong className="font-medium text-ink">{title}</strong>
          </p>
          <label htmlFor={`${id}-reason`} className="mt-5 block text-body font-medium">
            Lý do báo cáo
          </label>
          <select
            id={`${id}-reason`}
            required
            defaultValue=""
            className="mt-2 min-h-12 w-full rounded-lg border border-border bg-white px-3 text-base"
          >
            <option value="" disabled>
              Chọn lý do
            </option>
            <option>Thông tin hoặc giá không chính xác</option>
            <option>Hình ảnh không đúng căn nhà</option>
            <option>Tin trùng lặp hoặc đã cho thuê</option>
            <option>Nội dung không phù hợp</option>
            <option>Lý do khác</option>
          </select>
          <label htmlFor={`${id}-note`} className="mt-5 block text-body font-medium">
            Thông tin bổ sung <span className="font-normal text-muted">(không bắt buộc)</span>
          </label>
          <textarea
            id={`${id}-note`}
            rows={3}
            maxLength={1000}
            className="mt-2 w-full resize-y rounded-lg border border-border p-3 text-base"
            placeholder="Mô tả điều bạn muốn phản ánh…"
          />
          <p className="mt-2 text-caption text-muted">
            Biểu mẫu thử nghiệm, chưa gửi dữ liệu đến hệ thống.
          </p>
          <button type="submit" className="button-primary mt-5 w-full">
            Gửi báo cáo mẫu
          </button>
        </form>
      )}
    </DialogAction>
  );
}
