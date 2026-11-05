'use client';

import { useState } from 'react';

/** Uses the selected file's object URL. Native controls play only after a user gesture. */
export function LocalVideoPreview({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <>
      <video
        src={src}
        controls
        playsInline
        preload="metadata"
        aria-label="Xem trước video đã chọn"
        onError={() => setFailed(true)}
        onLoadedData={() => setFailed(false)}
        className="aspect-video w-full rounded-xl bg-surface"
      />
      {failed && (
        <p role="status" className="rounded-lg bg-warning-soft p-3 text-sm text-navy">
          Trình duyệt không phát được video này. File vẫn được giữ trên thiết bị; hệ thống sẽ kiểm
          tra khi bạn gửi tin. Bạn có thể chọn video khác để xem trước ngay.
        </p>
      )}
    </>
  );
}
