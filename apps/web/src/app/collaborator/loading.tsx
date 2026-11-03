export default function Loading() {
  return (
    <div role="status" className="space-y-4 p-6" aria-label="Đang tải khu vực cộng tác viên">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="h-36 animate-pulse rounded-xl bg-slate-100 motion-reduce:animate-none"
        />
      ))}
    </div>
  );
}
