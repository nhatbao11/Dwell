'use client';

import { useId, useState, type ReactNode } from 'react';
import { X } from '@/components/ui/icons';
import { DialogSurface } from './DialogSurface';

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
  const [open, setOpen] = useState(false);
  const titleId = useId();
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {label}
      </button>
      <DialogSurface open={open} onClose={() => setOpen(false)} labelledBy={titleId}>
        <div className="flex items-start justify-between gap-5 border-b border-border p-4 sm:p-6">
          <h2 id={titleId} className="text-base font-semibold text-navy sm:text-lg">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Đóng"
            className="icon-button -mt-1 -mr-1 shrink-0"
            onClick={() => setOpen(false)}
          >
            <X size={20} />
          </button>
        </div>
        <div className="p-4 sm:p-6">{children}</div>
      </DialogSurface>
    </>
  );
}
