'use client';

import { useEffect, useRef, useState } from 'react';
import { RefreshCw, Wifi } from '@/components/ui/icons';

/** Keep the current page mounted so losing connectivity never clears form state. */
export function OfflineScreen() {
  const dialog = useRef<HTMLDialogElement>(null);
  const retryButton = useRef<HTMLButtonElement>(null);
  const [offline, setOffline] = useState(false);
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const sync = () => {
      setOffline(!navigator.onLine);
      setMessage('');
    };
    sync();
    window.addEventListener('offline', sync);
    window.addEventListener('online', sync);
    return () => {
      window.removeEventListener('offline', sync);
      window.removeEventListener('online', sync);
    };
  }, []);

  useEffect(() => {
    const element = dialog.current;
    if (!offline || !element) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    element.showModal();
    retryButton.current?.focus();
    return () => {
      element.close();
      document.body.style.overflow = overflow;
    };
  }, [offline]);

  if (!offline) return null;
  return (
    <dialog
      ref={dialog}
      aria-labelledby="offline-title"
      aria-describedby="offline-description"
      onCancel={(event) => event.preventDefault()}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none border-0 bg-canvas p-4 text-ink backdrop:bg-canvas sm:p-6"
    >
      <div className="flex min-h-full items-center justify-center">
        <section className="w-full max-w-md rounded-3xl border border-border bg-white px-6 py-10 text-center shadow-sm sm:p-10">
          <span
            aria-hidden="true"
            className="relative mx-auto mb-6 flex size-20 items-center justify-center rounded-full bg-surface text-navy"
          >
            <Wifi size={34} />
            <span className="absolute h-12 w-1 -rotate-45 rounded-full bg-navy ring-4 ring-surface" />
          </span>
          <h2 id="offline-title" className="text-xl font-semibold text-navy sm:text-2xl">
            Không có kết nối mạng
          </h2>
          <p id="offline-description" className="mt-3 text-sm leading-6 text-muted">
            Kiểm tra Wi-Fi hoặc dữ liệu di động để tiếp tục. Nội dung đang nhập vẫn được giữ nguyên.
          </p>
          <button
            ref={retryButton}
            type="button"
            disabled={checking}
            className="button-primary mx-auto mt-6 inline-flex items-center justify-center gap-2"
            onClick={async () => {
              if (checking) return;
              setChecking(true);
              setMessage('');
              try {
                if (!navigator.onLine) throw new Error('offline');
                const response = await fetch(
                  `/brand/logo-color.png?connectionCheck=${Date.now()}`,
                  { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(5000) },
                );
                if (!response.ok) throw new Error('unreachable');
                setOffline(false);
              } catch {
                setMessage('Vẫn chưa kết nối được. Bạn thử kiểm tra mạng nhé.');
              } finally {
                setChecking(false);
              }
            }}
          >
            <RefreshCw
              size={16}
              className={checking ? 'animate-spin motion-reduce:animate-none' : ''}
            />
            {checking ? 'Đang kiểm tra…' : 'Thử lại'}
          </button>
          <p role="status" className="mt-4 text-xs leading-5 text-muted">
            {message}
          </p>
        </section>
      </div>
    </dialog>
  );
}
