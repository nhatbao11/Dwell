'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw } from '@/components/ui/icons';
import { EmptyState } from '@/components/ui/EmptyState';

export function RentalUnavailable() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <EmptyState
      title="Tạm thời chưa tải được tin đăng"
      description="Kết nối tới dịch vụ tin đăng đang gián đoạn. Vui lòng thử lại sau ít phút."
      actions={
        <button
          type="button"
          className="button-outline inline-flex size-10 items-center justify-center !p-0"
          disabled={pending}
          aria-label="Tải lại"
          title="Tải lại"
          onClick={() => startTransition(() => router.refresh())}
        >
          <RefreshCw size={16} className={pending ? 'animate-spin' : ''} />
        </button>
      }
    />
  );
}
