import type { ContactMessage } from '../../types';

export function MessageBubble({
  message,
  showDate,
}: {
  message: ContactMessage;
  showDate: boolean;
}) {
  return (
    <>
      {showDate && <p className="my-3 text-center text-caption text-muted">{message.dayLabel}</p>}
      <div className={`mt-3 flex ${message.sender === 'tenant' ? 'justify-end' : 'justify-start'}`}>
        <div
          className={`max-w-[90%] rounded-xl px-3.5 py-2.5 sm:max-w-[85%] ${message.sender === 'tenant' ? 'rounded-br-sm bg-navy text-white' : 'rounded-bl-sm bg-surface text-ink'}`}
        >
          <p className="whitespace-pre-wrap break-words text-body leading-6">{message.text}</p>
          <p
            className={`mt-1 text-caption ${message.sender === 'tenant' ? 'text-white/75' : 'text-muted'}`}
          >
            {message.timeLabel}
            {message.delivery === 'preview'
              ? ' · Bản dựng, chưa gửi'
              : message.sender === 'tenant'
                ? ' · Đã gửi'
                : ''}
          </p>
        </div>
      </div>
    </>
  );
}
