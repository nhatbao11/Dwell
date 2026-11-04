import { AdminAppointmentsView } from '@/features/admin/AdminAppointmentsView';
export const metadata = {
  title: 'Dwell',
  description: 'Theo dõi lịch hẹn xem phòng trong bản mẫu quản trị Dwell.',
};
export default function AppointmentsPage() {
  return <AdminAppointmentsView />;
}
