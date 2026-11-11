import type { ReactNode } from 'react';

interface SectionHeadingProps {
  title: string;
  description?: string;
  action?: ReactNode;
}
export function SectionHeading({ title, description, action }: SectionHeadingProps) {
  return (
    <div className="flex flex-col justify-between gap-2 sm:gap-3 md:flex-row md:items-end md:gap-8">
      <div className="min-w-0">
        <h2 className="section-title">{title}</h2>
        {description && (
          <p className="mt-1 max-w-[560px] text-[13px] leading-relaxed text-muted sm:mt-2 sm:text-body">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0 text-label font-medium text-navy">{action}</div>}
    </div>
  );
}
