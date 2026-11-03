import { AdminCollaboratorsView } from '@/features/collaborator/AdminCollaboratorsView';
export const metadata = { title: 'Quản lý Cộng tác viên' };
export default function Page() {
  return <AdminCollaboratorsView section="assignments" />;
}
