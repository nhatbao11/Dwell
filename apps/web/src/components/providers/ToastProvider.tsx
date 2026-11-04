'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { X } from '@/components/ui/icons';
import { Alert, type FeedbackTone } from '@/components/ui/Alert';

interface ToastInput {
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
  return (
    <li
      data-tone={toast.tone}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
      className="toast-notification pointer-events-auto rounded-2xl shadow-[0_12px_36px_-8px_rgba(25,49,88,0.25)]"
    >
      <Alert tone={toast.tone} announce={false} className="toast-content backdrop-blur-md">
        <div className="flex items-start justify-between gap-3">
          <p className="py-0.5 font-medium">{toast.message}</p>
          <button
            type="button"
            aria-label={`Đóng thông báo: ${toast.message}`}
            className="-my-2 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-black/5"
            onClick={() => dismiss(toast.id)}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      </Alert>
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
      duration: input.duration ?? (tone === 'error' ? 6000 : 5000),
      sequence: next,
    };
    setMessages((current) => [...current.filter((item) => item.id !== toast.id), toast].slice(-3));
    setAnnouncement(toast);
    return toast.id;
  }, []);
  return (
    <ToastContext.Provider value={{ notify, dismiss }}>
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
          className="pointer-events-none fixed top-[max(1rem,env(safe-area-inset-top))] right-4 left-4 z-[200] ml-auto max-w-sm sm:top-6 sm:right-6 sm:left-auto sm:w-96"
        >
          <ul className="space-y-3">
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
