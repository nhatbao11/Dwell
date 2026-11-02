import { SearchX, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export function EmptyState({
  title,
  description,
  icon: Icon = SearchX,
  actions,
}: {
  title: string;
  description: string;
  icon?: LucideIcon;
  actions?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-white px-5 py-10 text-center sm:py-14">
      <Icon size={32} strokeWidth={1.5} className="mx-auto text-muted" aria-hidden="true" />
      <h2 className="mt-4 text-lg font-medium text-navy">{title}</h2>
      <p className="mx-auto mt-2 max-w-lg text-body text-muted">{description}</p>
      {actions && <div className="mt-5 flex flex-wrap justify-center gap-3">{actions}</div>}
    </div>
  );
}
