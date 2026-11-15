import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { publicPageMetadata } from '@/lib/seo';
import { parseRentalSearchParams } from '@/features/rentals/utils/search-params';
import { rentalProvincePageHref } from '@/features/rentals/utils/area-seo';
import { getRentalProvincePage } from '@/features/rentals/data/rental-area.server';
import { RentalDataError } from '@/features/rentals/data/rentals.server';
import { RentalUnavailable } from '@/features/rentals/components/RentalUnavailable';
import { RentalProvinceView } from '@/features/rentals/RentalProvinceView';
import type { RentalSearchParams } from '@/features/rentals/types';

// This catalogue requires a live availability check before rendering its content.
export const instant = false;

interface ProvincePageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<RentalSearchParams>;
}

export async function generateMetadata({
  params,
  searchParams,
}: ProvincePageProps): Promise<Metadata> {
  const { slug } = await params;
  const query = parseRentalSearchParams(await searchParams);
  try {
    const data = await getRentalProvincePage(slug, query.page);
    if (!data) notFound();
    return publicPageMetadata({
      title: `Phòng trọ, studio và căn hộ cho thuê tại ${data.province.name}${query.page > 1 ? ` — Trang ${query.page}` : ''}`,
      description: `Khám phá các phòng trọ, căn hộ studio và căn hộ dịch vụ đang mở cho thuê tại ${data.province.name}. Công khai rõ giá thuê cơ bản, diện tích, tiền cọc và từng khoản phí định kỳ trên Dwell.`,
      path: rentalProvincePageHref(`/khu-vuc/${slug}`, query.page),
    });
  } catch (error) {
    if (!(error instanceof RentalDataError)) throw error;
    return {
      title: 'Tạm thời chưa tải được khu vực | Dwell',
      robots: { index: false, follow: false },
    };
  }
}

export default async function ProvincePage({ params, searchParams }: ProvincePageProps) {
  const { slug } = await params;
  const { page } = parseRentalSearchParams(await searchParams);
  let data;
  try {
    data = await getRentalProvincePage(slug, page);
  } catch (error) {
    if (!(error instanceof RentalDataError)) throw error;
    return (
      <main id="noi-dung" className="page-container py-12">
        <RentalUnavailable />
      </main>
    );
  }
  if (!data) notFound();
  return <RentalProvinceView {...data} path={`/khu-vuc/${slug}`} />;
}
