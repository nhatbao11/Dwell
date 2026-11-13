import { useEffect, useState, useSyncExternalStore } from 'react';
import type { BackgroundUploads } from '../background-uploads';

export function BackgroundUploadPanel({
  files,
  store,
  consent,
  expanded,
  onStart,
  onRetry,
}: {
  files: File[];
  store: BackgroundUploads;
  consent: boolean;
  expanded: boolean;
  onStart: () => void;
  onRetry: (file: File) => void;
}) {
  const uploads = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!files.length) return;
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, [files.length]);
  if (!files.length) return null;
  const byFile = new Map(uploads.map((upload) => [upload.file, upload]));
  const expired = (upload: (typeof uploads)[number] | undefined) =>
    upload?.status === 'uploaded' && !(now < upload.validUntil);
  const done = files.filter(
    (file) => byFile.get(file)?.status === 'uploaded' && !expired(byFile.get(file)),
  ).length;
  const total = files.reduce((size, file) => size + file.size, 0);
  const bytes = files.reduce(
    (size, file) => size + (expired(byFile.get(file)) ? 0 : byFile.get(file)?.loaded || 0),
    0,
  );
  const percent = total ? Math.round((100 * bytes) / total) : 0;
  const waiting = files.some(
    (file) =>
      !byFile.has(file) || byFile.get(file)?.status === 'failed' || expired(byFile.get(file)),
  );
  const failed = uploads.some((upload) => upload.status === 'failed' || expired(upload));
  return (
    <section
      aria-label="Tải ảnh/video trước khi gửi tin"
      className="min-w-0 space-y-3 rounded-xl border border-border bg-surface/50 p-3 sm:p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-navy">Tải ảnh/video trong lúc điền tiếp</h2>
          <p className="mt-1 text-sm text-muted">
            {uploads.length
              ? `Đã tải ${done}/${files.length} tệp · ${percent}% dung lượng.`
              : 'Bắt đầu tải rồi điền tiếp các bước sau để giảm thời gian chờ khi gửi duyệt.'}
          </p>
        </div>
        {waiting && (
          <button
            type="button"
            className="button-outline text-sm"
            disabled={!consent}
            onClick={onStart}
          >
            {uploads.length ? 'Tải các tệp còn lại' : 'Bắt đầu tải ảnh/video'}
          </button>
        )}
      </div>
      {uploads.length > 0 && (
        <progress
          aria-label="Tiến trình tải ảnh/video"
          max={100}
          value={percent}
          className="block h-2 w-full accent-navy"
        />
      )}
      {!consent && (
        <p className="text-xs text-muted">
          Xác nhận quyền sử dụng ảnh/video ở trên để bắt đầu tải.
        </p>
      )}
      {(expanded || failed) && uploads.length > 0 && (
        <ul className="space-y-3">
          {files.map((file, index) => {
            const upload = byFile.get(file);
            const status = upload?.status;
            return (
              <li key={index} className="flex min-w-0 items-start gap-2 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="break-all font-medium text-navy">{file.name}</p>
                  <p className={status === 'failed' ? 'text-error' : 'text-muted'}>
                    {expired(upload)
                      ? 'Phiên tải tạm đã hết hạn. Tải lại hoặc tiếp tục gửi tin.'
                      : status === 'uploaded'
                        ? 'Đã tải lên · chưa gửi duyệt'
                        : status === 'failed'
                          ? upload?.error || 'Tải chưa thành công.'
                          : status === 'uploading'
                            ? `Đang tải ${file.size ? Math.round((100 * (upload?.loaded || 0)) / file.size) : 0}%`
                            : status === 'queued'
                              ? 'Đang chờ tải'
                              : 'Chưa tải'}
                  </p>
                </div>
                {(status === 'failed' || expired(upload)) && (
                  <button
                    type="button"
                    className="text-link shrink-0 text-sm"
                    disabled={!consent}
                    aria-label={`Thử lại ${file.name}`}
                    onClick={() => onRetry(file)}
                  >
                    Thử lại
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-xs leading-5 text-muted">
        Tệp tạm được giữ tối đa 1 giờ. Giữ tab này mở trong lúc tải; nội dung chỉ được gửi duyệt khi
        bạn xác nhận ở bước 6.
      </p>
    </section>
  );
}
