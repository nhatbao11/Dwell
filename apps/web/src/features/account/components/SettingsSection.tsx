import type { ReactNode } from 'react';

export function SettingsSection({
  id,
  title,
  description,
  action,
  children,
  note,
}: {
  id: string;
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
  note?: string;
}) {
  return (
    <section
      aria-labelledby={id}
      className="overflow-hidden rounded-xl border border-border bg-white"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 id={id} className="text-base font-semibold text-navy">
            {title}
          </h2>
          <p className="mt-1 text-sm leading-6 text-muted">{description}</p>
        </div>
        {action}
      </div>
      {children}
      {note && (
        <p className="border-t border-border bg-surface/60 px-5 py-3 text-sm leading-6 text-muted">
          {note}
        </p>
      )}
    </section>
  );
}
export function AccountDetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 gap-1 border-b border-border px-5 py-3 last:border-b-0 sm:grid-cols-[176px_minmax(0,1fr)] sm:items-center sm:gap-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="min-w-0 break-words text-body text-ink">{children}</dd>
    </div>
  );
}
