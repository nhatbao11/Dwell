import type { SubmissionProgress } from '../submission-uploader';

export function SubmissionProgressView({
  progress,
  message,
}: {
  progress: SubmissionProgress | null;
  message: string;
}) {
  const stages = ['preparing', 'uploading', 'confirming'];
  const current = stages.indexOf(progress?.stage || 'preparing');
  return (
    <section
      aria-label="Tiến trình gửi tin"
      aria-busy="true"
      className="mt-4 space-y-3 rounded-xl border border-navy/20 bg-surface p-4"
    >
      <h2 className="text-sm font-semibold text-navy">Đang gửi tin của bạn</h2>
      <ol className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted">
        {['Chuẩn bị', 'Tải ảnh/video', 'Xác nhận gửi tin'].map((label, index) => (
          <li
            key={label}
            aria-current={index === current ? 'step' : undefined}
            className={index === current ? 'font-semibold text-navy' : ''}
          >
            {index < current ? '✓' : index + 1}. {label}
          </li>
        ))}
      </ol>
      {progress?.stage === 'uploading' && (
        <progress
          aria-label="Tiến trình tải tệp để gửi duyệt"
          max={100}
          value={progress.percent}
          className="block h-2 w-full accent-navy"
        />
      )}
      <p role="status" aria-live="polite" className="break-words text-sm text-navy">
        {message || 'Đang chuẩn bị tin đăng…'}
      </p>
      <p className="text-xs text-muted">
        Giữ trang mở đến khi xác nhận đã nhận tin. Ảnh/video sẽ tiếp tục được xử lý trong nền sau
        đó.
      </p>
    </section>
  );
}
