'use client';
import { DetailRows, WorkspaceDialog } from '@/components/ui/WorkspaceUI';
import { useCollaboration } from './CollaborationProvider';
import { ConfirmationLine, Status } from './CollaborationUI';
import { VERIFICATIONS, VIEWING_STATES, formatDate } from '../config';
export function ViewingDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const { viewings, assignments, requests, profiles } = useCollaboration();
  const v = viewings.find((v) => v.id === id);
  if (!v) return null;
  const a = assignments.find((a) => a.id === v.assignmentId)!;
  const r = requests.find((r) => r.id === a.requestId)!;
  return (
    <WorkspaceDialog open title={`Chi tiết lịch dẫn khách · ${v.id}`} onClose={onClose}>
      <DetailRows
        rows={[
          ['Thời gian xem', formatDate(v.at, true)],
          ['Khu vực', v.area],
          ['Tin đăng', v.listingId],
          ['Assignment ID', a.id],
          ['Cộng tác viên', profiles.find((p) => p.id === a.collaboratorId)?.name],
          ['Người thuê', r.tenantName],
          ['Trạng thái', <Status key="state" value={v.status} labels={VIEWING_STATES} />],
          [
            'Xác nhận người thuê',
            <ConfirmationLine key="tenant" label="Người thuê" confirmed={v.tenantConfirmed} />,
          ],
          [
            'Xác nhận chủ nhà',
            <ConfirmationLine key="landlord" label="Chủ nhà" confirmed={v.landlordConfirmed} />,
          ],
          ['Kết quả', v.result ?? 'Chưa ghi kết quả'],
          [
            'Xác minh',
            v.verification ? (
              <Status key="verify" value={v.verification} labels={VERIFICATIONS} />
            ) : (
              'Chưa có báo cáo'
            ),
          ],
        ]}
      />
      {v.note && <p className="mt-4 text-sm leading-6">{v.note}</p>}
      <p className="mt-4 text-xs leading-5 text-muted">
        Lịch chỉ được người thuê và chủ nhà xác nhận. CTV và Admin không xác nhận thay hai bên.
      </p>
    </WorkspaceDialog>
  );
}
