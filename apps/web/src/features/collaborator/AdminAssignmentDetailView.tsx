'use client';
import { useCollaboration } from './components/CollaborationProvider';
import { AssignmentDetail } from './components/AssignmentDetail';
import { AdminAssignmentActions } from './components/AdminWorkDialogs';
import { PreviewGate } from './components/CollaborationUI';
export function AdminAssignmentDetailView({ id }: { id: string }) {
  const { assignments } = useCollaboration();
  const job = assignments.find((a) => a.id === id);
  return (
    <div className="collaboration-workspace">
      <PreviewGate>
        <AssignmentDetail
          id={id}
          admin
          actions={job ? <AdminAssignmentActions job={job} /> : undefined}
        />
      </PreviewGate>
    </div>
  );
}
