import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

export type FeedbackTone = 'success' | 'error' | 'warning' | 'info';

const styles = {
  success: { icon: CircleCheck, className: 'border-emerald-200 bg-emerald-50 text-emerald-900' },
  error: { icon: CircleAlert, className: 'border-red-200 bg-red-50 text-red-900' },
  warning: { icon: TriangleAlert, className: 'border-amber-200 bg-amber-50 text-amber-950' },
  info: { icon: Info, className: 'border-navy/15 bg-[#eef3fa] text-navy' },
};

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
  const { icon: Icon, className: colors } = styles[tone];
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
