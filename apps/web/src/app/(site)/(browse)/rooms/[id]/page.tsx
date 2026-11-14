import { publicPageMetadata } from '@/lib/seo';
import type { Metadata } from 'next';
import type { RentalListing } from '@dwell/types';
import { notFound } from 'next/navigation';
import { RoomDetailView } from '@/features/rentals/RoomDetailView';
import {
  getRelatedRentals,
  getRoomDetail,
  RentalDataError,
} from '@/features/rentals/data/rentals.server';
import { RentalUnavailable } from '@/features/rentals/components/RentalUnavailable';
import { publicAreaLabel } from '@/lib/location-label';
import { formatMoney } from '@/lib/format';

interface RoomPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: RoomPageProps): Promise<Metadata> {
  const { id } = await params;
  let room;
  try {
    room = await getRoomDetail(id);
  } catch (error) {
    if (!(error instanceof RentalDataError)) throw error;
    return { title: 'Dwell', robots: { index: false, follow: false } };
  }
  if (!room) return { title: 'Dwell', robots: { index: false, follow: false } };
  const description = `${room.typeLabel} ${room.areaSqm} m² tại ${publicAreaLabel(room.property)}, giá ${formatMoney(room.basePriceMonthly)}/tháng. Xem ảnh thực tế, tiền cọc, tiện ích và các khoản phí trên Dwell.`;
  return publicPageMetadata({
    title: room.title,
    description,
    path: `/rooms/${encodeURIComponent(room.id)}`,
    image: room.image.src,
  });
}

export default async function RoomPage({ params }: RoomPageProps) {
  const { id } = await params;
  let room;
  let relatedRooms: RentalListing[];
  try {
    room = await getRoomDetail(id);
    if (!room) notFound();
    try {
      relatedRooms = await getRelatedRentals(room);
    } catch (error) {
      if (!(error instanceof RentalDataError)) throw error;
      relatedRooms = [];
    }
  } catch (error) {
    if (!(error instanceof RentalDataError)) throw error;
    return (
      <main id="noi-dung" className="page-container py-12">
        <RentalUnavailable />
      </main>
    );
  }
  return <RoomDetailView room={room} relatedRooms={relatedRooms} />;
}
