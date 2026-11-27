import { JsonLd } from '@/components/seo/JsonLd';
import { absoluteUrl, SITE_DESCRIPTION } from '@/config/seo';
import { Suspense } from 'react';
import { PropertyType } from '@dwell/types';
import { FeaturedListingsSkeleton } from '@/features/rentals/components/search/FeaturedListings';
import {
  getRecentRentals,
  getRentalAreas,
  searchRentals,
  RentalDataError,
} from '@/features/rentals/data/rentals.server';
import type { RentalSearchParams } from '@/features/rentals/types';
import { Hero } from './components/Hero';
import { BackToTop } from './components/BackToTop';
import { FeaturedListings } from '@/features/rentals/components/search/FeaturedListings';
import { RentalUnavailable } from '@/features/rentals/components/RentalUnavailable';
import {
  parseRentalSearchParams,
  isRentalSearchActive,
  getRentalSearchBadges,
} from '@/features/rentals/utils/search-params';
import { TransparencySection } from './components/TransparencySection';
import { LocationsSection } from './components/LocationsSection';
import { RecentListings } from './components/RecentListings';
import { HowItWorks } from './components/HowItWorks';
import { LandlordCTA } from './components/LandlordCTA';
import { HomeGuidesSection } from '@/features/guides/HomeGuidesSection';
import { SUPPORT_EMAIL, SUPPORT_PHONE } from '@/config/contact';

async function FeaturedSection({ searchParams }: { searchParams: Promise<RentalSearchParams> }) {
  const query = parseRentalSearchParams(await searchParams);
  const active = isRentalSearchActive(query);
  let residentialOnly: import('@dwell/types').RentalListing[];
  let commercialOnly: import('@dwell/types').RentalListing[];
  let total: number;
  let totalAvailable: number;

  try {
    if (active) {
      const result = await searchRentals(query);
      residentialOnly = result.listings
        .filter(
          (l) =>
            l.typeLabel !== 'Mặt bằng' && l.property.propertyType !== PropertyType.COMMERCIAL_SPACE,
        )
        .slice(0, 12);
      commercialOnly = result.listings
        .filter(
          (l) =>
            l.typeLabel === 'Mặt bằng' || l.property.propertyType === PropertyType.COMMERCIAL_SPACE,
        )
        .slice(0, 12);
      total = result.total;
      totalAvailable = result.totalAvailable;
    } else {
      const [residentialResult, commercialResult] = await Promise.all([
        searchRentals({
          ...query,
          types: ['Phòng trọ', 'Studio', 'Căn hộ dịch vụ', 'Villa', 'Biệt thự', 'Căn hộ'],
          propertyType: '',
          typeLabel: '',
        }),
        searchRentals({
          ...query,
          types: [],
          propertyType: PropertyType.COMMERCIAL_SPACE,
          typeLabel: 'Mặt bằng',
        }),
      ]);

      residentialOnly = residentialResult.listings
        .filter(
          (l) =>
            l.typeLabel !== 'Mặt bằng' && l.property.propertyType !== PropertyType.COMMERCIAL_SPACE,
        )
        .slice(0, 12);
      commercialOnly = commercialResult.listings.slice(0, 12);
      total = residentialResult.total + commercialResult.total;
      totalAvailable = residentialResult.totalAvailable + commercialResult.totalAvailable;
    }
  } catch (error) {
    if (!(error instanceof RentalDataError)) throw error;
    return (
      <section id="tin-noi-bat" className="page-container section-space">
        <RentalUnavailable />
      </section>
    );
  }

  return (
    <FeaturedListings
      residentialListings={residentialOnly}
      commercialListings={commercialOnly}
      listings={[...residentialOnly, ...commercialOnly]}
      total={total}
      totalAvailable={totalAvailable}
      active={active}
      badges={active ? getRentalSearchBadges(query) : []}
    />
  );
}
async function RecentSection({ transparency = false }: { transparency?: boolean }) {
  let listings;
  try {
    listings = await getRecentRentals(4);
  } catch (error) {
    if (!(error instanceof RentalDataError)) throw error;
    return null;
  }
  return transparency ? (
    listings[0] && <TransparencySection listing={listings[0]} />
  ) : (
    <RecentListings listings={listings.slice(0, 4)} />
  );
}
async function AreasSection() {
  let areas: import('@/features/rentals/types').RentalAreaSummary[] = [];
  try {
    areas = await getRentalAreas();
  } catch (error) {
    if (!(error instanceof RentalDataError)) throw error;
  }
  return <LocationsSection areas={areas} />;
}

export function HomePageView({ searchParams }: { searchParams: Promise<RentalSearchParams> }) {
  return (
    <>
      <main id="noi-dung">
        <Hero searchParams={searchParams} />
        <Suspense fallback={<FeaturedListingsSkeleton />}>
          <FeaturedSection searchParams={searchParams} />
        </Suspense>
        <Suspense fallback={null}>
          <RecentSection transparency />
        </Suspense>
        <Suspense fallback={null}>
          <AreasSection />
        </Suspense>
        <Suspense fallback={null}>
          <RecentSection />
        </Suspense>
        <HowItWorks />
        <HomeGuidesSection />
        <LandlordCTA />
        <BackToTop />
      </main>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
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
              image: absoluteUrl('/brand/logo-color.png'),
              email: SUPPORT_EMAIL,
              telephone: SUPPORT_PHONE,
              contactPoint: {
                '@type': 'ContactPoint',
                contactType: 'customer support',
                telephone: SUPPORT_PHONE,
                email: SUPPORT_EMAIL,
                availableLanguage: 'Vietnamese',
              },
            },
            {
              '@type': 'WebSite',
              '@id': absoluteUrl('/#website'),
              name: 'Dwell',
              alternateName: 'Dwell Việt Nam',
              url: absoluteUrl('/'),
              description: SITE_DESCRIPTION,
              inLanguage: 'vi-VN',
              publisher: { '@id': absoluteUrl('/#organization') },
              potentialAction: {
                '@type': 'SearchAction',
                target: {
                  '@type': 'EntryPoint',
                  urlTemplate: `${absoluteUrl('/search')}?district={search_term_string}`,
                },
                'query-input': 'required name=search_term_string',
              },
            },
            {
              '@type': 'WebPage',
              '@id': absoluteUrl('/#webpage'),
              url: absoluteUrl('/'),
              name: 'Tìm phòng trọ, studio và căn hộ cho thuê | Dwell',
              description: SITE_DESCRIPTION,
              inLanguage: 'vi-VN',
              isPartOf: { '@id': absoluteUrl('/#website') },
              about: { '@id': absoluteUrl('/#organization') },
            },
            {
              '@type': 'ItemList',
              '@id': absoluteUrl('/#navigation'),
              name: 'Danh mục chính trên Dwell',
              itemListElement: [
                {
                  '@type': 'SiteNavigationElement',
                  position: 1,
                  name: 'Tìm phòng trọ, Studio & Căn hộ',
                  description:
                    'Tra cứu phòng trọ, studio và căn hộ theo khu vực, mức giá, diện tích và tiện ích với bảng kê chi phí cố định rõ ràng.',
                  url: absoluteUrl('/search'),
                },
                {
                  '@type': 'SiteNavigationElement',
                  position: 2,
                  name: 'Cẩm nang thuê nhà minh bạch',
                  description:
                    'Kinh nghiệm kiểm tra phòng thực tế, cách tính tiền điện nước, lưu ý đọc hợp đồng đặt cọc và thủ tục đăng ký tạm trú.',
                  url: absoluteUrl('/cam-nang'),
                },
                {
                  '@type': 'SiteNavigationElement',
                  position: 3,
                  name: 'Kinh nghiệm xem phòng trọ & studio thực tế',
                  description:
                    '7 hạng mục cần kiểm tra trực tiếp khi đi xem phòng trọ, studio cho sinh viên và người đi làm để tránh phát sinh chi phí ẩn.',
                  url: absoluteUrl('/cam-nang/kinh-nghiem-thue-phong-tro-sinh-vien-nguoi-di-lam'),
                },
                {
                  '@type': 'SiteNavigationElement',
                  position: 4,
                  name: 'Cách tính tiền điện nước & chi phí thuê trọ',
                  description:
                    'Hướng dẫn phân biệt giá điện nước theo định mức, cách đọc đồng hồ riêng và công thức tính tổng chi phí cố định hàng tháng.',
                  url: absoluteUrl('/cam-nang/cach-tinh-tien-dien-nuoc-va-chi-phi-thue-tro'),
                },
                {
                  '@type': 'SiteNavigationElement',
                  position: 5,
                  name: 'Lưu ý hợp đồng thuê nhà & đặt cọc an toàn',
                  description:
                    'Các điều khoản quan trọng cần kiểm tra trong biên nhận đặt cọc và hợp đồng thuê phòng để bảo vệ quyền lợi hoàn cọc.',
                  url: absoluteUrl('/cam-nang/luu-y-hop-dong-thue-nha-va-dat-coc-phong-tro'),
                },
              ],
            },
          ],
        }}
      />
    </>
  );
}
