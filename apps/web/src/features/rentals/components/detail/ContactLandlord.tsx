'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MessageSquare } from '@/components/ui/icons';
import type { RentalListingDetail } from '@dwell/types';
import { openConversation } from '@/features/account/data/communications.client';
import { contactMessagesHref } from '@/lib/routes';

export function ContactLandlord({
  room,
  compact = false,
  label,
}: {
  room: Pick<RentalListingDetail, 'id'>;
  compact?: boolean;
  label?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function contact() {
    setPending(true);
    setError('');
    try {
      const conversationId = await openConversation(room.id);
      router.push(contactMessagesHref(conversationId));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể mở hội thoại.');
    } finally {
      setPending(false);
    }
  }
  return (
    <div className={compact ? 'relative shrink-0' : 'w-full'}>
      <button
        type="button"
        disabled={pending}
        onClick={() => void contact()}
        className={`flex items-center justify-center gap-1.5 rounded-lg bg-navy font-semibold text-white transition-colors hover:bg-primary-hover disabled:cursor-wait disabled:opacity-60 sm:gap-2 ${
          compact
            ? 'min-h-10 whitespace-nowrap px-3 py-2 text-[13px] sm:min-h-12 sm:px-6 sm:text-body'
            : 'min-h-11 w-full px-4 py-2.5 text-[13.5px] sm:min-h-12 sm:py-3 sm:text-body'
        }`}
      >
        <MessageSquare size={compact ? 15 : 18} className="shrink-0 sm:size-[18px]" />
        <span>
          {pending
            ? compact
              ? 'Đang mở…'
              : 'Đang mở hội thoại…'
            : label || (compact ? 'Nhắn chủ nhà' : 'Nhắn tin chủ nhà')}
        </span>
      </button>
      {error && (
        <p
          role="alert"
          className={
            compact
              ? 'absolute right-0 bottom-full mb-2 w-60 rounded-lg border border-error-border bg-error-soft px-3 py-2 text-xs text-error shadow-md'
              : 'mt-2 text-sm text-error'
          }
        >
          {error}
        </p>
      )}
    </div>
  );
}
