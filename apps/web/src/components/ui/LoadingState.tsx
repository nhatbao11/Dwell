import { Loader2 } from './icons';

export function LoadingState({
  label = 'Đang tải dữ liệu…',
  className = '',
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex min-h-40 flex-col items-center justify-center gap-3 p-8 text-center text-muted ${className}`}
    >
      <Loader2 size={28} className="animate-spin text-navy" aria-hidden="true" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}
