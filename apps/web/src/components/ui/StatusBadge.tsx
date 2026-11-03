import type { ReactNode } from 'react';
import { FEEDBACK_APPEARANCE } from '@/config/feedback';
export type StatusTone = keyof typeof FEEDBACK_APPEARANCE | 'danger';
/** `danger` remains an alias for existing feature view models; its semantic color is error. */
export function StatusBadge({
  children,
  tone = 'neutral',
  dot = false,
  className = '',
}: {
  children: ReactNode;
  tone?: StatusTone;
  dot?: boolean;
  className?: string;
}) {
  const appearance = FEEDBACK_APPEARANCE[tone === 'danger' ? 'error' : tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-[11.5px] font-medium leading-[17px] ${appearance.badge} ${className}`}
    >
      {dot && <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />}
      {children}
    </span>
  );
}
