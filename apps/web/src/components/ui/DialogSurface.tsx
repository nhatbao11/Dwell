'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import styles from './DialogSurface.module.css';

const CLOSE_DURATION_MS = 300;

/** Native modal supplies focus trapping, Escape, and focus restoration, with smooth mobile bottom-sheet open & close animations. */
export function DialogSurface({
  open,
  onClose,
  labelledBy,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [rendered, setRendered] = useState(open);
  const [active, setActive] = useState(false);

  if (open && !rendered) {
    setRendered(true);
  }
  if (!open && active) {
    setActive(false);
  }

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        try {
          dialog.showModal();
        } catch {
          // ignore if already open
        }
      }
      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setActive(true);
        });
      });
      return () => {
        window.cancelAnimationFrame(raf1);
        window.cancelAnimationFrame(raf2);
      };
    }

    if (rendered) {
      const timer = window.setTimeout(() => {
        if (dialog.open) {
          dialog.close();
        }
        setRendered(false);
      }, CLOSE_DURATION_MS);
      return () => window.clearTimeout(timer);
    }
  }, [open, rendered]);

  useEffect(() => {
    if (!rendered) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [rendered]);

  useEffect(() => {
    if (!rendered) return;
    const viewport = window.visualViewport;
    const dialog = ref.current;
    if (!viewport || !dialog) return;
    const resize = () => {
      dialog.style.setProperty('--dialog-viewport-height', `${viewport.height}px`);
      dialog.style.setProperty(
        '--dialog-keyboard-inset',
        `${Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)}px`,
      );
    };
    resize();
    viewport.addEventListener('resize', resize);
    viewport.addEventListener('scroll', resize);
    return () => {
      viewport.removeEventListener('resize', resize);
      viewport.removeEventListener('scroll', resize);
    };
  }, [rendered]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onClose={() => {
        // Forms may close the native dialog after saving. Keep React's open state in sync.
        if (open) onClose();
      }}
      data-state={open && active ? 'open' : 'closing'}
      onCancel={(event) => {
        // State owns closing, including forms that cannot close during a pending save.
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      className={`dialog-surface ${styles.surface} z-[10000] max-h-[90dvh] w-full overflow-y-auto overscroll-contain rounded-t-2xl border-t border-border bg-white p-0 pb-[env(safe-area-inset-bottom)] text-ink shadow-2xl sm:m-auto sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100%-2rem)] sm:rounded-2xl sm:border sm:pb-0 ${wide ? 'sm:max-w-6xl' : 'sm:max-w-lg'}`}
    >
      <div
        aria-hidden="true"
        className="mx-auto mt-2.5 mb-0.5 h-1 w-10 shrink-0 rounded-full bg-[#CBD5E1] sm:hidden"
      />
      {rendered && children}
    </dialog>
  );
}
