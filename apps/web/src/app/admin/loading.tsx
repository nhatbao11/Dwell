export default function AdminLoading() {
  return (
    <div role="status" aria-label="Đang tải dữ liệu quản trị" className="space-y-5">
      <span className="sr-only">Đang tải dữ liệu quản trị…</span>
      <div className="h-9 w-60 animate-pulse rounded-lg bg-slate-200" />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-xl border border-border bg-white" />
        ))}
      </div>
      <div className="h-96 animate-pulse rounded-xl border border-border bg-white" />
    </div>
  );
}
