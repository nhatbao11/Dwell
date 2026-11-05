'use client';

import { useState } from 'react';
import { validateVideoMetadata } from '../video-validation';

/** Uses the selected file's object URL. Native controls play only after a user gesture. */
export function LocalVideoPreview({
  src,
  onMetadata,
}: {
  src: string;
  onMetadata?: (metadata: {
    seconds: number;
    width: number;
    height: number;
    validationError?: string;
  }) => void;
}) {
  const [failed, setFailed] = useState(false);
  const [validationError, setValidationError] = useState<string | undefined>();
  return (
    <>
      <video
        src={src}
        controls
        playsInline
        preload="metadata"
        aria-label="Xem trước video đã chọn"
        onLoadedMetadata={(event) => {
          const player = event.currentTarget;
          if (!Number.isFinite(player.duration) || !player.videoWidth || !player.videoHeight)
            return;
          let message: string | undefined;
          try {
            validateVideoMetadata(player);
          } catch (error) {
            message = error instanceof Error ? error.message : 'Video chưa đạt yêu cầu.';
          }
          setValidationError(message);
          onMetadata?.({
            seconds: player.duration,
            width: player.videoWidth,
            height: player.videoHeight,
            validationError: message,
          });
        }}
        onError={() => setFailed(true)}
        onLoadedData={() => setFailed(false)}
        className="aspect-video w-full rounded-xl bg-surface"
      />
      {validationError && (
        <p role="alert" className="text-sm text-error">
          {validationError}
        </p>
      )}
      {failed && (
        <p role="status" className="rounded-lg bg-warning-soft p-3 text-sm text-navy">
          Trình duyệt không phát được video này. File vẫn được giữ trên thiết bị; hệ thống sẽ kiểm
          tra khi bạn gửi tin. Bạn có thể chọn video khác để xem trước ngay.
        </p>
      )}
    </>
  );
}
