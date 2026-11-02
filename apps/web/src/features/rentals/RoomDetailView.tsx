import type { RentalListing, RentalListingDetail } from '@dwell/types';
import { SiteLayout } from '@/components/layout/SiteLayout';
import { RoomHeading } from '@/features/rentals/components/detail/RoomHeading';
import { RoomGallery } from '@/features/rentals/components/detail/RoomGallery';
import { RoomFacts } from '@/features/rentals/components/detail/RoomFacts';
import { RoomCosts } from '@/features/rentals/components/detail/RoomCosts';
import { RoomConditions } from '@/features/rentals/components/detail/RoomConditions';
import { RoomDescription } from '@/features/rentals/components/detail/RoomDescription';
import { RoomAmenities } from '@/features/rentals/components/detail/RoomAmenities';
import { RoomLocation } from '@/features/rentals/components/detail/RoomLocation';
import { RoomVerification } from '@/features/rentals/components/detail/RoomVerification';
import { RoomSidebar, MobileRoomContact } from '@/features/rentals/components/detail/RoomSidebar';
import { RelatedRooms } from '@/features/rentals/components/detail/RelatedRooms';

interface RoomDetailViewProps {
  room: RentalListingDetail;
  relatedRooms: RentalListing[];
}

export function RoomDetailView({ room, relatedRooms }: RoomDetailViewProps) {
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: room.title,
    description: `Tin đăng mẫu: ${room.typeLabel} ${room.areaSqm} m² tại ${room.property.district}.`,
    inLanguage: 'vi-VN',
    isPartOf: { '@type': 'WebSite', name: 'Dwell' },
  };
  return (
    <SiteLayout
      className="room-page"
      footerVariant="compact"
      bottomBar={<MobileRoomContact room={room} />}
    >
      <main id="noi-dung" className="page-container">
        <RoomHeading key={`heading-${room.id}`} room={room} />
        <RoomGallery key={`gallery-${room.id}`} photos={room.gallery} title={room.title} />
        <div className="mt-7 grid gap-8 sm:mt-8 lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)] lg:gap-8 xl:gap-10">
          <div className="min-w-0">
            <RoomFacts room={room} />
            <RoomCosts room={room} />
            <RoomConditions room={room} />
            <RoomDescription room={room} />
            <RoomAmenities room={room} />
            <RoomLocation room={room} />
            <RoomVerification title={room.title} />
          </div>
          <RoomSidebar key={`sidebar-${room.id}`} room={room} />
        </div>
        <RelatedRooms listings={relatedRooms} />
      </main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\u003c') }}
      />
    </SiteLayout>
  );
}
