'use client';

import { RefreshCw } from '@/components/ui/icons';
import { PageState } from '@/components/ui/PageState';
import './globals.css';

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="vi">
      <head>
        <title>Dwell — Có lỗi xảy ra</title>
      </head>
      <body className="[font-family:Arial,sans-serif]">
        <PageState
          kind="error"
          title="Dwell đang gặp sự cố"
          description="Trang hiện chưa thể hiển thị. Bạn hãy thử tải lại; nếu sự cố tiếp diễn, vui lòng quay lại sau."
          actions={
            <button
              type="button"
              onClick={retry}
              aria-label="Tải lại"
              title="Tải lại"
              className="button-primary inline-flex size-10 items-center justify-center !p-0"
            >
              <RefreshCw size={16} />
            </button>
          }
        />
      </body>
    </html>
  );
}
