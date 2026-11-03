import type { LucideIcon } from '@/components/ui/icons';
import type { ReactNode } from 'react';
export function FinanceCard({
  title,
  description,
  caption,
  children,
}: {
  title: string;
  description?: string;
  caption?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="finance-card">
      <header>
        <div>
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>
        {caption && <span>{caption}</span>}
      </header>
      <div className="finance-card-body">{children}</div>
    </section>
  );
}
export function FinanceKpi({
  label,
  value,
  note,
  icon: Icon,
  children,
}: {
  label: string;
  value: ReactNode;
  note: string;
  icon: LucideIcon;
  children?: ReactNode;
}) {
  return (
    <section className="finance-kpi">
      <div>
        <span>{label}</span>
        <Icon size={15} />
      </div>
      <strong>{value}</strong>
      <p>{note}</p>
      {children}
    </section>
  );
}
export function FinanceRows({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="finance-detail-rows">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
