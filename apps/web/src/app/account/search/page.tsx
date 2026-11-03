import { WorkplaceSearchView } from '@/features/rentals/workplace/WorkplaceSearchView';
import { getWorkplaceSearchPreview } from '@/features/rentals/data/rentals.server';
import '@/features/rentals/workplace/workplace.css';
export const metadata = {
  title: 'Tìm trọ gần công ty',
  description:
    'Tìm phòng trọ trong bán kính 5 km quanh công ty, so sánh giá và khoảng cách trên bản đồ.',
};
export default async function Page() {
  const data = await getWorkplaceSearchPreview();
  return <WorkplaceSearchView data={data} />;
}
