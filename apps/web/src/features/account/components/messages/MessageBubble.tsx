import type { ContactMessage } from '../../types';

export function MessageBubble({
  message,
  showDate,
  showNewDivider = false,
  outgoingSender = 'tenant',
  seen = false,
}: {
  message: ContactMessage;
  showDate: boolean;
  showNewDivider?: boolean;
  outgoingSender?: ContactMessage['sender'];
  seen?: boolean;
}) {
  const isOutgoing = message.sender === outgoingSender;
  const isNewIncoming = !isOutgoing && Boolean(message.isNew);

  return (
    <>
      {showDate && (
        <div className="my-3 flex items-center justify-center">
          <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-medium text-muted">
            {message.dayLabel}
          </span>
        </div>
      )}
      {showNewDivider && (
        <div className="my-3 flex items-center gap-2.5" role="separator" aria-label="Tin nhắn mới">
          <div className="h-px flex-1 bg-[#93C5FD]" />
          <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold text-[#1D4ED8]">
            Tin nhắn mới
          </span>
          <div className="h-px flex-1 bg-[#93C5FD]" />
        </div>
      )}
      <div className={`mt-2.5 flex ${isOutgoing ? 'justify-end' : 'justify-start'}`}>
        <div
          className={`max-w-[86%] rounded-2xl px-3.5 py-2 sm:max-w-[78%] sm:py-2.5 ${
            isOutgoing
              ? 'rounded-br-xs bg-navy text-white shadow-2xs'
              : isNewIncoming
                ? 'rounded-bl-xs border border-[#93C5FD] bg-[#EFF6FF] text-ink shadow-2xs'
                : 'rounded-bl-xs border border-border/80 bg-white text-ink shadow-2xs'
          }`}
        >
          <p className="whitespace-pre-wrap break-words text-[14px] leading-[1.45] sm:text-body sm:leading-6">
            {message.text}
          </p>
          <p
            className={`mt-1 flex items-center gap-1 text-[11px] tabular-nums ${
              isOutgoing
                ? 'justify-end text-white/75'
                : isNewIncoming
                  ? 'font-semibold text-[#1D4ED8]'
                  : 'text-muted'
            }`}
          >
            <span>{message.timeLabel}</span>
            {message.delivery === 'preview' ? (
              <span>· Bản nháp</span>
            ) : isOutgoing ? (
              <span>· {seen ? 'Đã xem' : 'Đã gửi'}</span>
            ) : isNewIncoming ? (
              <span>· Mới</span>
            ) : null}
          </p>
        </div>
      </div>
    </>
  );
}
