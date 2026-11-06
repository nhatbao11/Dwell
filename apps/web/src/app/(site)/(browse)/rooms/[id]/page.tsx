import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { RoomDetailView } from '@/features/rentals/RoomDetailView';
import {
  getRelatedRentals,
  getRoomDetail,
  RentalDataError,
} from '@/features/rentals/data/rentals.server';
import { RentalUnavailable } from '@/features/rentals/components/RentalUnavailable';
import { publicAreaLabel } from '@/lib/location-label';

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
  const description = `${room.typeLabel} ${room.areaSqm} m² tại ${publicAreaLabel(room.property)}. Xem chi phí thuê, tiền cọc, tiện ích và điều kiện thuê rõ ràng cùng Dwell.`;
  return {
    title: `${room.title} | Dwell`,
    description,
    openGraph: {
      title: `${room.title} | Dwell`,
      description,
      locale: 'vi_VN',
      type: 'website',
      siteName: 'Dwell',
      images: [{ url: room.image.src, alt: room.title }],
    },
  };
}

export default async function RoomPage({ params }: RoomPageProps) {
  const { id } = await params;
  let room, relatedRooms;
  try {
    room = await getRoomDetail(id);
    if (!room) notFound();
    relatedRooms = await getRelatedRentals(room);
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
