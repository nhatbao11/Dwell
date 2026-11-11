'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/** Native modal supplies focus trapping, Escape, and focus restoration. */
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
  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
    };
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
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
      className={`dialog-surface max-h-[88dvh] w-full overflow-y-auto rounded-t-2xl border-t border-border bg-white p-0 pb-[env(safe-area-inset-bottom)] text-ink shadow-2xl backdrop:bg-navy/45 backdrop:backdrop-blur-[1px] sm:m-auto sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100%-2rem)] sm:rounded-2xl sm:border sm:pb-0 ${wide ? 'sm:max-w-6xl' : 'sm:max-w-lg'}`}
    >
      <div
        aria-hidden="true"
        className="mx-auto mt-2.5 mb-0.5 h-1 w-9 shrink-0 rounded-full bg-[#D4DAE3] sm:hidden"
      />
      {open && children}
    </dialog>
  );
}
