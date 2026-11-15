import Link from 'next/link';
import { JsonLd } from '@/components/seo/JsonLd';
import { absoluteUrl } from '@/config/seo';
import { RoomCard } from './components/RoomCard';
import type { ProvinceOption } from './config/search-options';
import type { RentalSearchQuery, RentalSearchResult } from './types';
import { rentalSearchHref } from './utils/search-params';
import { rentalProvincePageHref } from './utils/area-seo';
import { RENTAL_PAGE_SIZE } from './config/search-options';

export function RentalProvinceView({
  province,
  query,
  result,
  path,
}: {
  province: ProvinceOption;
  query: RentalSearchQuery;
  result: RentalSearchResult;
  path: string;
}) {
  const url = absoluteUrl(rentalProvincePageHref(path, query.page));
  const title = `Phòng trọ, studio và căn hộ cho thuê tại ${province.name}`;
  return (
    <main id="noi-dung" className="page-container py-6 sm:py-10">
      <nav aria-label="Đường dẫn" className="mb-4 flex flex-wrap gap-2 text-sm text-muted">
        <Link href="/" className="text-link">
          Trang chủ
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/search" className="text-link">
          Tìm phòng
        </Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{province.name}</span>
      </nav>
      <header className="mb-6 max-w-3xl space-y-3">
        <h1 className="text-2xl leading-snug font-semibold text-navy sm:text-3xl">
          {title}
          {query.page > 1 ? ` — Trang ${query.page}` : ''}
        </h1>
        <p className="text-sm leading-7 text-muted">
          Khám phá {result.total} tin đang công khai tại {province.name}. So sánh giá thuê, diện
          tích, tiền cọc và từng khoản phí trước khi liên hệ chủ nhà.
        </p>
        <Link className="button-outline inline-flex" href={rentalSearchHref(query, { page: 1 })}>
          Lọc theo giá, diện tích và tiện ích
        </Link>
      </header>
      <section
        aria-label={`Tin cho thuê tại ${province.name}`}
        className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3"
      >
        {result.listings.map((listing, index) => (
          <RoomCard key={listing.id} listing={listing} priority={index < 2} showAvailability />
        ))}
      </section>
      <nav
        aria-label="Phân trang khu vực"
        className="mt-8 flex flex-wrap items-center justify-center gap-5 text-sm"
      >
        {query.page > 1 && (
          <Link
            className="text-link"
            href={rentalProvincePageHref(path, query.page - 1)}
            prefetch={false}
          >
            Trang trước
          </Link>
        )}
        <span>
          Trang {query.page}/{result.pageCount}
        </span>
        {query.page < result.pageCount && (
          <Link
            className="text-link"
            href={rentalProvincePageHref(path, query.page + 1)}
            prefetch={false}
          >
            Trang sau
          </Link>
        )}
      </nav>
      <p className="mt-8 text-sm leading-7 text-muted">
        Thông tin do người đăng cung cấp. Hãy xem phòng thực tế, kiểm tra các khoản phí và thỏa
        thuận hợp đồng trước khi đặt cọc.
      </p>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              '@id': url,
              url,
              name: title,
              description: `Danh sách phòng trọ, căn hộ studio và căn hộ dịch vụ đang cho thuê tại ${province.name} với bảng kê chi phí minh bạch.`,
              inLanguage: 'vi-VN',
              isPartOf: { '@id': absoluteUrl('/#website') },
              publisher: { '@id': absoluteUrl('/#organization') },
              breadcrumb: { '@id': `${url}#breadcrumb` },
              mainEntity: {
                '@type': 'ItemList',
                numberOfItems: result.listings.length,
                itemListElement: result.listings.map((listing, index) => ({
                  '@type': 'ListItem',
                  position: (query.page - 1) * RENTAL_PAGE_SIZE + index + 1,
                  name: listing.title,
                  url: absoluteUrl(`/rooms/${encodeURIComponent(listing.id)}`),
                })),
              },
            },
            {
              '@type': 'BreadcrumbList',
              '@id': `${url}#breadcrumb`,
              itemListElement: [
                { name: 'Trang chủ', item: absoluteUrl('/') },
                { name: 'Tìm phòng', item: absoluteUrl('/search') },
                { name: province.name, item: url },
              ].map((item, index) => ({ '@type': 'ListItem', position: index + 1, ...item })),
            },
            {
              '@type': 'Organization',
              '@id': absoluteUrl('/#organization'),
              name: 'Dwell',
              url: absoluteUrl('/'),
              logo: {
                '@type': 'ImageObject',
                url: absoluteUrl('/icon-512.png'),
                width: 512,
                height: 512,
              },
            },
          ],
        }}
      />
    </main>
  );
}
