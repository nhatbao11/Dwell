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
}: {
  room: RentalListingDetail;
  compact?: boolean;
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
    <div className="w-full">
      <button
        type="button"
        disabled={pending}
        onClick={() => void contact()}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-navy px-4 py-3 text-body font-semibold text-white transition-colors hover:bg-primary-hover disabled:cursor-wait disabled:opacity-60"
      >
        <MessageSquare size={18} />
        {pending ? 'Đang mở hội thoại…' : compact ? 'Liên hệ' : 'Nhắn tin chủ nhà'}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
