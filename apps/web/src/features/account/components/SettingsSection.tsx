import type { ReactNode } from 'react';
import type { LucideIcon } from '@/components/ui/icons';

export function SettingsSection({
  id,
  title,
  description,
  action,
  children,
  note,
  icon: Icon,
}: {
  id: string;
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
  note?: string;
  icon?: LucideIcon;
}) {
  return (
    <section
      aria-labelledby={id}
      className="overflow-hidden rounded-xl border border-border bg-white"
    >
      <div className="flex flex-col items-stretch justify-between gap-2.5 border-b border-border px-3.5 py-3.5 sm:flex-row sm:items-start sm:gap-3 sm:px-5 sm:py-4">
        <div className="flex min-w-0 flex-1 items-start gap-2.5 sm:gap-3">
          {Icon && (
            <span className="flex size-7.5 shrink-0 items-center justify-center rounded-lg bg-surface text-navy sm:size-8">
              <Icon size={16} aria-hidden="true" className="sm:size-[18px]" />
            </span>
          )}
          <div className="min-w-0">
            <h2 id={id} className="text-[14.5px] font-semibold text-navy sm:text-base">
              {title}
            </h2>
            <p className="mt-0.5 text-[12.5px] leading-5 text-muted sm:mt-1 sm:text-sm sm:leading-6">
              {description}
            </p>
          </div>
        </div>
        {action && <div className="shrink-0 [&_button]:w-full sm:[&_button]:w-auto">{action}</div>}
      </div>
      {children}
      {note && (
        <p className="border-t border-border bg-surface/40 px-4 py-2.5 text-caption leading-5 text-muted sm:px-5">
          {note}
        </p>
      )}
    </section>
  );
}
export function AccountDetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 gap-0.5 border-b border-border px-3.5 py-2.5 last:border-b-0 sm:grid-cols-[176px_minmax(0,1fr)] sm:items-center sm:gap-4 sm:px-5 sm:py-2.5">
      <dt className="text-xs text-muted sm:text-sm">{label}</dt>
      <dd className="min-w-0 break-words text-[13.5px] font-medium text-ink sm:text-sm sm:font-normal">
        {children}
      </dd>
    </div>
  );
}
