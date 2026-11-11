'use client';

import { RefreshCw } from '@/components/ui/icons';
import { PageState } from '@/components/ui/PageState';

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <PageState
      kind="error"
      title="Chưa thể tải nội dung này"
      description="Đã có sự cố khi mở trang. Bạn có thể thử lại hoặc quay về trang chủ."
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
  );
}
