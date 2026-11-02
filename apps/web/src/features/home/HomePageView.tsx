import { Suspense } from 'react';
import { SiteLayout } from '@/components/layout/SiteLayout';
import { FeaturedListingsSkeleton } from '@/features/rentals/components/search/FeaturedListings';
import {
  getFeaturedRental,
  getRecentRentals,
  getRentalAreas,
} from '@/features/rentals/data/rentals.server';
import type { RentalSearchParams } from '@/features/rentals/types';
import { Hero } from './components/Hero';
import { HomeRentalResults } from './components/HomeRentalResults';
import { TransparencySection } from './components/TransparencySection';
import { LocationsSection } from './components/LocationsSection';
import { RecentListings } from './components/RecentListings';
import { HowItWorks } from './components/HowItWorks';
import { LandlordCTA } from './components/LandlordCTA';

export async function HomePageView({
  searchParams,
}: {
  searchParams: Promise<RentalSearchParams>;
}) {
  const [featuredRental, recentRentals, areas] = await Promise.all([
    getFeaturedRental(),
    getRecentRentals(),
    getRentalAreas(),
  ]);
  return (
    <SiteLayout>
      <main id="noi-dung">
        <Hero searchParams={searchParams} />
        <Suspense fallback={<FeaturedListingsSkeleton />}>
          <HomeRentalResults searchParams={searchParams} />
        </Suspense>
        {featuredRental && <TransparencySection listing={featuredRental} />}
        <LocationsSection areas={areas} />
        <RecentListings listings={recentRentals} />
        <HowItWorks />
        <LandlordCTA />
      </main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: 'Dwell',
            description: 'Nền tảng tìm nhà với thông tin rõ ràng và chi phí minh bạch.',
            inLanguage: 'vi-VN',
          }),
        }}
      />
    </SiteLayout>
  );
}
