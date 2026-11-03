import { CollaboratorJobsView } from '@/features/collaborator/CollaboratorJobsView';
export const metadata = { title: 'Lịch sử công việc' };
export default function Page() {
  return <CollaboratorJobsView history />;
}
