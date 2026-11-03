import type { ReactNode } from 'react';

import { FEEDBACK_APPEARANCE, type FeedbackTone } from '@/config/feedback';
export type { FeedbackTone } from '@/config/feedback';

export function Alert({
  children,
  tone = 'info',
  title,
  className = '',
  announce = true,
}: {
  children: ReactNode;
  tone?: FeedbackTone;
  title?: string;
  className?: string;
  announce?: boolean;
}) {
  const { icon: Icon, alert: colors } = FEEDBACK_APPEARANCE[tone];
  return (
    <div
      role={announce ? (tone === 'error' ? 'alert' : 'status') : undefined}
      aria-atomic={announce ? true : undefined}
      className={`flex items-start gap-3 rounded-xl border p-4 text-sm leading-6 ${colors} ${className}`}
    >
      <Icon size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 break-words">
        {title && <p className="font-semibold">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}
