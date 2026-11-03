'use client';

import { useId, useRef, type ReactNode } from 'react';
import { X } from '@/components/ui/icons';

interface DialogActionProps {
  label: ReactNode;
  title: string;
  children: ReactNode;
  className?: string;
}
export function DialogAction({
  label,
  title,
  children,
  className = 'text-link',
}: DialogActionProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return (
    <>
      <button type="button" className={className} onClick={() => ref.current?.showModal()}>
        {label}
      </button>
      <dialog
        ref={ref}
        aria-labelledby={titleId}
        className="preview-dialog"
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            const bounds = event.currentTarget.getBoundingClientRect();
            if (
              event.clientX < bounds.left ||
              event.clientX > bounds.right ||
              event.clientY < bounds.top ||
              event.clientY > bounds.bottom
            )
              ref.current?.close();
          }
        }}
      >
        <div className="flex items-start justify-between gap-5 border-b border-border p-5 sm:p-7">
          <h2 id={titleId} className="text-lg font-semibold text-navy">
            {title}
          </h2>
          <button
            type="button"
            autoFocus
            aria-label="Đóng"
            className="icon-button -mt-2 -mr-2 shrink-0"
            onClick={() => ref.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <div className="p-5 sm:p-7">{children}</div>
      </dialog>
    </>
  );
}
