'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft } from '@/components/ui/icons';

export function RoomBackButton() {
  const router = useRouter();

  function goBack() {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.replace('/search');
    }
  }

  return (
    <button
      type="button"
      onClick={goBack}
      aria-label="Quay lại"
      title="Quay lại"
      className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-navy transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
    >
      <ArrowLeft size={16} aria-hidden="true" />
    </button>
  );
}
