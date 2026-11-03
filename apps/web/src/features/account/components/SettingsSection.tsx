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
      <div className="flex flex-col items-start justify-between sm:flex-row gap-3 border-b border-border px-5 py-4">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          {Icon && (
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface text-navy">
              <Icon size={18} aria-hidden="true" />
            </span>
          )}
          <div>
            <h2 id={id} className="text-base font-semibold text-navy">
              {title}
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted">{description}</p>
          </div>
        </div>
        {action}
      </div>
      {children}
      {note && (
        <p className="border-t border-border bg-surface/40 px-5 py-2.5 text-caption leading-5 text-muted">
          {note}
        </p>
      )}
    </section>
  );
}
export function AccountDetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 gap-1 border-b border-border px-5 py-3 sm:py-2.5 last:border-b-0 sm:grid-cols-[176px_minmax(0,1fr)] sm:items-center sm:gap-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="min-w-0 break-words text-body sm:text-sm text-ink">{children}</dd>
    </div>
  );
}
