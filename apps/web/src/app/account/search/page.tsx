// Client session UI resolves after hydration.
export const instant = false;
import { WorkplaceSearchView } from '@/features/rentals/workplace/WorkplaceSearchView';
import { getWorkplaceSearchPreview } from '@/features/rentals/data/rentals.server';
import '@/features/rentals/workplace/workplace.css';
export const metadata = {
  title: 'Tìm nhà gần nơi làm việc | Dwell',
  description:
    'Tìm phòng trọ thật trong bán kính 5 hoặc 10 km quanh công ty, so sánh giá và khoảng cách trên bản đồ.',
};
export default async function Page() {
  const data = await getWorkplaceSearchPreview();
  return <WorkplaceSearchView data={data} />;
}
