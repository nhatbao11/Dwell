import Link from 'next/link';
import { House, SearchX } from 'lucide-react';
import { SiteLayout } from '@/components/layout/SiteLayout';

export default function RoomNotFound() {
  return (
    <SiteLayout footerVariant="compact">
      <main
        id="noi-dung"
        className="page-container flex min-h-[60vh] flex-col items-center justify-center py-16 text-center"
      >
        <SearchX size={44} strokeWidth={1.4} className="text-navy" />
        <p className="mt-6 text-label font-medium text-muted">Không tìm thấy tin đăng</p>
        <h1 className="mt-3 text-3xl font-semibold text-navy">Phòng bạn tìm chưa có trên Dwell</h1>
        <p className="mt-4 max-w-md text-body text-muted">
          Tin có thể đã được gỡ hoặc đường dẫn chưa chính xác. Bạn có thể quay lại để khám phá các
          không gian khác.
        </p>
        <Link href="/#tin-noi-bat" className="button-primary mt-7">
          <House size={18} />
          Quay lại tìm phòng
        </Link>
      </main>
    </SiteLayout>
  );
}
