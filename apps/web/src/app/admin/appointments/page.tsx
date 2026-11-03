import { AdminAppointmentsView } from '@/features/admin/AdminAppointmentsView';
export const metadata = {
  title: 'Danh sách lịch hẹn',
  description: 'Theo dõi lịch hẹn xem phòng trong bản mẫu quản trị Dwell.',
};
export default function AppointmentsPage() {
  return <AdminAppointmentsView />;
}
