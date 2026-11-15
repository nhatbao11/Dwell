'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MessageSquare } from '@/components/ui/icons';
import { useToast } from '@/components/providers/ToastProvider';
import type { RentalListingDetail } from '@dwell/types';
import { openConversation } from '@/features/account/data/communications.client';
import { AuthRequestError } from '@/lib/auth-session';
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
  const { notify } = useToast();
  const [pending, setPending] = useState(false);

  async function contact() {
    setPending(true);
    try {
      const conversationId = await openConversation(room.id);
      router.push(contactMessagesHref(conversationId));
    } catch (cause) {
      const needsLogin = cause instanceof AuthRequestError && cause.status === 401;
      notify({
        id: 'contact-landlord',
        tone: needsLogin ? 'info' : 'error',
        message: needsLogin
          ? 'Vui lòng đăng nhập để nhắn tin cho chủ nhà.'
          : cause instanceof Error
            ? cause.message
            : 'Không thể mở hội thoại.',
      });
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
    </div>
  );
}
