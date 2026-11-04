// Client session UI resolves after hydration.
export const instant = false;
import { DashboardEntry } from '@/components/session/DashboardEntry';
export const metadata = { title: 'Dwell' };
export default function Page() {
  return <DashboardEntry />;
}
