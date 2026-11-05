'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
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
          className="button-outline"
          disabled={pending}
          onClick={() => startTransition(() => router.refresh())}
        >
          {pending ? 'Đang tải lại…' : 'Thử lại'}
        </button>
      }
    />
  );
}
