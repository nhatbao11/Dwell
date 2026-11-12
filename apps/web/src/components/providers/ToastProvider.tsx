'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { X } from '@/components/ui/icons';
import { FEEDBACK_APPEARANCE, type FeedbackTone } from '@/config/feedback';

interface ToastInput {
  /** One short outcome or next action. Keep names, identifiers and detail on the page. */
  message: string;
  tone?: FeedbackTone;
  /** Milliseconds; 0 keeps the message visible until dismissed. */
  duration?: number;
  /** Replace a previous notification about the same operation. */
  id?: string;
}
interface ToastMessage {
  id: string;
  message: string;
  tone: FeedbackTone;
  duration: number;
  sequence: number;
}
const ToastContext = createContext<{
  notify: (input: ToastInput) => string;
  dismiss: (id: string) => void;
} | null>(null);

function subscribeVisibility(callback: () => void) {
  document.addEventListener('visibilitychange', callback);
  return () => document.removeEventListener('visibilitychange', callback);
}

function ToastItem({ toast, dismiss }: { toast: ToastMessage; dismiss: (id: string) => void }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const visible = useSyncExternalStore(
    subscribeVisibility,
    () => document.visibilityState === 'visible',
    () => true,
  );
  const remaining = useRef(toast.duration);
  useEffect(() => {
    if (!toast.duration || hovered || focused || !visible) return;
    const started = Date.now();
    const timer = window.setTimeout(() => dismiss(toast.id), remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - (Date.now() - started));
    };
  }, [toast.id, toast.duration, dismiss, hovered, focused, visible]);

  const { icon: Icon, alert: colors } = FEEDBACK_APPEARANCE[toast.tone];

  return (
    <li
      data-tone={toast.tone}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
      className="toast-notification pointer-events-auto min-w-0 max-w-full rounded-2xl shadow-[0_10px_28px_-6px_rgba(25,49,88,0.24)]"
    >
      <div
        className={`toast-content flex max-w-full items-center gap-2 border py-1.5 pr-2 pl-3 text-xs leading-5 backdrop-blur-md sm:text-[13px] ${colors}`}
      >
        <Icon size={15} className="shrink-0" aria-hidden="true" />
        <p className="min-w-0 flex-1 font-medium whitespace-normal [overflow-wrap:anywhere]">
          {toast.message}
        </p>
        <button
          type="button"
          aria-label={`Đóng thông báo: ${toast.message}`}
          className="flex size-6 shrink-0 items-center justify-center rounded-full opacity-75 transition-opacity hover:bg-black/5 hover:opacity-100"
          onClick={() => dismiss(toast.id)}
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<ToastMessage[]>([]);
  const [announcement, setAnnouncement] = useState<ToastMessage | null>(null);
  const sequence = useRef(0);
  const dismiss = useCallback((id: string) => {
    setMessages((current) => current.filter((item) => item.id !== id));
  }, []);
  const notify = useCallback((input: ToastInput) => {
    const tone = input.tone || 'success';
    const next = ++sequence.current;
    const toast: ToastMessage = {
      id: input.id || `toast-${next}`,
      message: input.message,
      tone,
      duration: input.duration ?? (tone === 'error' ? 4500 : 3200),
      sequence: next,
    };
    setMessages((current) => [...current.filter((item) => item.id !== toast.id), toast].slice(-2));
    setAnnouncement(toast);
    return toast.id;
  }, []);
  const contextValue = useMemo(() => ({ notify, dismiss }), [notify, dismiss]);
  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement && announcement.tone !== 'error' && (
          <span key={announcement.sequence}>{announcement.message}</span>
        )}
      </div>
      <div role="alert" aria-atomic="true" className="sr-only">
        {announcement?.tone === 'error' && (
          <span key={announcement.sequence}>{announcement.message}</span>
        )}
      </div>
      {messages.length > 0 && (
        <section
          aria-label="Thông báo"
          className="pointer-events-none fixed top-[calc(3.5rem+env(safe-area-inset-top))] right-3 left-3 z-[200] mx-auto max-w-[calc(100vw-1.5rem)] sm:top-4 sm:right-5 sm:left-auto sm:mx-0 sm:w-auto sm:max-w-md"
        >
          <ul className="flex flex-col items-center gap-1.5 sm:items-end sm:gap-2">
            {messages.map((toast) => (
              <ToastItem key={toast.sequence} toast={toast} dismiss={dismiss} />
            ))}
          </ul>
        </section>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within ToastProvider');
  return context;
}
