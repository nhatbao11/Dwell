import { AdminAppointmentsView } from '@/features/admin/AdminAppointmentsView';
// RequireSession withholds this page until the client session is ready.
export const instant = false;
export const metadata = {
  title: 'Dwell',
  description: 'Theo dõi lịch hẹn xem phòng và chăm sóc khách hàng trên Dwell.',
};
export default function AppointmentsPage() {
  return <AdminAppointmentsView />;
}
