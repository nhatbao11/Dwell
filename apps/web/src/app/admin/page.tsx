import { redirect } from 'next/navigation';
// RequireSession withholds this page until the client session is ready.
export const instant = false;
export default function AdminPage() {
  redirect('/admin/users');
}
