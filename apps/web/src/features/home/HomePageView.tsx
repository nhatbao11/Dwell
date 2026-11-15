import { JsonLd } from '@/components/seo/JsonLd';
import { absoluteUrl, SITE_DESCRIPTION } from '@/config/seo';
import { Suspense } from 'react';
import { FeaturedListingsSkeleton } from '@/features/rentals/components/search/FeaturedListings';
import {
  getRecentRentals,
  getRentalAreas,
  searchRentals,
  RentalDataError,
} from '@/features/rentals/data/rentals.server';
import type { RentalSearchParams } from '@/features/rentals/types';
import { Hero } from './components/Hero';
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
  let result;
  try {
    result = await searchRentals(query);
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
      {...result}
      listings={result.listings.slice(0, 9)}
      active={isRentalSearchActive(query)}
      badges={getRentalSearchBadges(query)}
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
  let areas;
  try {
    areas = await getRentalAreas();
  } catch (error) {
    if (!(error instanceof RentalDataError)) throw error;
    return null;
  }
  return <LocationsSection areas={areas.slice(0, 6)} />;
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
              logo: absoluteUrl('/brand/logo-color.png'),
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
              url: absoluteUrl('/'),
              description: SITE_DESCRIPTION,
              inLanguage: 'vi-VN',
              publisher: { '@id': absoluteUrl('/#organization') },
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
          ],
        }}
      />
    </>
  );
}
