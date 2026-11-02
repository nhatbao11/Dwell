'use client';

import { PageState } from '@/components/ui/PageState';

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <PageState
      kind="error"
      title="Chưa thể tải nội dung này"
      description="Đã có sự cố khi mở trang. Bạn có thể thử lại hoặc quay về trang chủ."
      actions={
        <button type="button" onClick={retry} className="button-primary">
          Thử lại
        </button>
      }
    />
  );
}
