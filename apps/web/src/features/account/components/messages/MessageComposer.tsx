import { useEffect, useRef, type FormEvent } from 'react';
import { Send } from '@/components/ui/icons';

export function MessageComposer({
  value,
  onChange,
  onSend,
  recipientLabel = 'chủ nhà',
  sending = false,
  onFocus,
  onBlur,
  isKeyboardOpen = false,
}: {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  recipientLabel?: string;
  sending?: boolean;
  onFocus?: () => void;
  onBlur?: () => void;
  isKeyboardOpen?: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  // Auto-grow textarea
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [value]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (value.trim() && !sending) onSend();
  }
  return (
    <form
      action="#"
      method="post"
      onSubmit={submit}
      className={`shrink-0 border-t border-border bg-white px-3 pt-2.5 sm:px-5 sm:py-3 ${
        isKeyboardOpen ? 'pb-2.5' : 'pb-[max(0.75rem,env(safe-area-inset-bottom))]'
      }`}
      aria-label="Soạn tin nhắn"
    >
      <div className="flex items-end gap-2">
        <label htmlFor="message-draft" className="sr-only">
          Nội dung tin nhắn
        </label>
        <textarea
          ref={ref}
          id="message-draft"
          name="message"
          rows={1}
          maxLength={2000}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onFocus={onFocus}
          onBlur={onBlur}
          onKeyDown={(event) => {
            if (
              event.key === 'Enter' &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing &&
              !sending
            ) {
              event.preventDefault();
              if (value.trim()) onSend();
            }
          }}
          placeholder={`Nhập tin nhắn cho ${recipientLabel}...`}
          className="min-h-10 min-w-0 flex-1 resize-none overflow-hidden rounded-xl border border-[#cbd3df] bg-white px-3 py-2.5 text-base text-ink transition-[height] focus:border-navy focus:outline-none"
        />
        <button
          type="submit"
          disabled={!value.trim() || sending}
          aria-label={sending ? 'Đang gửi tin nhắn' : 'Gửi tin nhắn'}
          className="mb-0.5 flex size-10 shrink-0 items-center justify-center rounded-lg bg-navy text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Send size={17} className={sending ? 'animate-pulse' : ''} />
        </button>
      </div>
      <p className="mt-2 hidden text-caption text-muted sm:block">
        <kbd className="font-medium">Enter</kbd> để gửi ·{' '}
        <kbd className="font-medium">Shift + Enter</kbd> để xuống dòng
        {value.length > 1500 ? ` · ${value.length}/2000` : ''}
      </p>
    </form>
  );
}
