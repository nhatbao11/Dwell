import { JsonLd } from '@/components/seo/JsonLd';
import { absoluteUrl } from '@/config/seo';
import { roomStructuredData } from './utils/room-seo';
import type { RentalListing, RentalListingDetail } from '@dwell/types';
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
import { searchableArea } from '@/lib/location-label';

interface RoomDetailViewProps {
  room: RentalListingDetail;
  relatedRooms: RentalListing[];
}

export function RoomDetailView({ room, relatedRooms }: RoomDetailViewProps) {
  const isCommercial =
    room.typeLabel === 'Mặt bằng' || room.property?.propertyType === 'COMMERCIAL_SPACE';

  return (
    <div
      className="room-page"
      data-dwell-room-title={room.title}
      data-dwell-room-province={room.property.province || ''}
      data-dwell-room-district={room.property.ward || room.property.district || ''}
      data-dwell-room-type={room.typeLabel || ''}
      data-dwell-room-price={String(room.basePriceMonthly || 0)}
    >
      <main id="noi-dung" className="page-container">
        <RoomHeading key={`heading-${room.id}`} room={room} />
        <RoomGallery
          key={`gallery-${room.id}`}
          photos={room.gallery}
          title={room.title}
          video={room.video}
        />
        <div className="mt-4 grid gap-5 sm:mt-6 sm:gap-7 lg:mt-8 lg:grid-cols-[minmax(0,2.1fr)_minmax(300px,1fr)] lg:gap-8 xl:gap-10">
          <div className="room-detail-sections min-w-0">
            <div data-testid="room-detail-facts">
              <RoomFacts room={room} />
            </div>
            <RoomCosts room={room} />
            <RoomConditions room={room} />
            <RoomDescription room={room} />
            <RoomAmenities room={room} />
            <RoomLocation room={room} />
            <RoomVerification roomId={room.id} title={room.title} isCommercial={isCommercial} />
          </div>
          <RoomSidebar key={`sidebar-${room.id}`} room={room} />
        </div>
        <RelatedRooms
          listings={relatedRooms}
          area={searchableArea(room.property)}
          isCommercial={isCommercial}
        />
      </main>
      <JsonLd
        data={roomStructuredData(room, absoluteUrl(`/rooms/${encodeURIComponent(room.id)}`))}
      />
      <MobileRoomContact room={room} />
    </div>
  );
}
