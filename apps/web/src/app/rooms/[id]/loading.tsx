import { SiteLayout } from '@/components/layout/SiteLayout';

export default function RoomLoading() {
  return (
    <SiteLayout footerVariant="compact">
      <main
        id="noi-dung"
        className="page-container py-8"
        aria-busy="true"
        aria-label="Đang tải chi tiết phòng"
      >
        <div className="h-5 w-48 animate-pulse rounded bg-surface" />
        <div className="mt-6 h-10 max-w-xl animate-pulse rounded bg-surface" />
        <div className="mt-6 h-[300px] animate-pulse rounded-xl bg-surface md:h-[468px]" />
        <div className="mt-8 grid gap-8 lg:grid-cols-[2fr_1fr]">
          <div className="h-80 animate-pulse rounded-xl bg-surface" />
          <div className="h-60 animate-pulse rounded-xl bg-surface" />
        </div>
      </main>
    </SiteLayout>
  );
}
