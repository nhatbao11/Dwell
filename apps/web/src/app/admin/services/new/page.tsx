import { AdminServiceFormView } from '@/features/admin/AdminServiceFormView';
// RequireSession withholds this page until the client session is ready.
export const instant = false;
export const metadata = { title: 'Dwell' };
export default function Page() {
  return <AdminServiceFormView />;
}
