// Browser-only demo session defers the page until hydration.
export const instant = false;
import { DashboardEntry } from '@/components/session/DashboardEntry';
export const metadata = { title: 'Không gian của bạn' };
export default function Page() {
  return <DashboardEntry />;
}
