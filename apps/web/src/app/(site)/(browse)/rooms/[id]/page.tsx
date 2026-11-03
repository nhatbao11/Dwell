import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { RoomDetailView } from '@/features/rentals/RoomDetailView';
import {
  getRentalStaticParams,
  getRelatedRentals,
  getRoomDetail,
} from '@/features/rentals/data/rentals.server';

interface RoomPageProps {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  return getRentalStaticParams();
}

export async function generateMetadata({ params }: RoomPageProps): Promise<Metadata> {
  const { id } = await params;
  const room = await getRoomDetail(id);
  if (!room) return { title: 'Không tìm thấy tin đăng', robots: { index: false, follow: false } };
  const description = `${room.typeLabel} ${room.areaSqm} m² tại ${room.property.ward}, ${room.property.district}. Xem chi phí thuê, tiền cọc, tiện ích và điều kiện thuê rõ ràng cùng Dwell. Tin đăng mẫu.`;
  return {
    title: room.title,
    description,
    openGraph: {
      title: `${room.title} | Dwell`,
      description,
      locale: 'vi_VN',
      type: 'website',
      siteName: 'Dwell',
    },
  };
}

export default async function RoomPage({ params }: RoomPageProps) {
  const { id } = await params;
  const room = await getRoomDetail(id);
  if (!room) notFound();
  const relatedRooms = await getRelatedRentals(room);
  return <RoomDetailView room={room} relatedRooms={relatedRooms} />;
}
