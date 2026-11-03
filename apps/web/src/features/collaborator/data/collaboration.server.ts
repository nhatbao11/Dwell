import 'server-only';
import { COLLABORATION_PREVIEW } from '../mocks/collaboration-data';
import type { CollaborationData, CollaborationEvent } from '../types';
/** Preview only. Replace with independently authorized REST endpoints. */
export async function getCollaborationPreview(): Promise<CollaborationData> {
  const data = COLLABORATION_PREVIEW;
  const events: CollaborationEvent[] = [...data.events];
  function add(entityId: string, at: string | null, actor: string, title: string, note = '') {
    if (!at || events.some((e) => e.entityId === entityId && e.title === title)) return;
    events.push({ id: `initial-${entityId}-${title}`, entityId, at, actor, title, note });
  }
  for (const profile of data.profiles)
    add(profile.id, profile.activatedAt, 'Nguyễn Thu Trang', 'Phê duyệt hồ sơ cộng tác viên');
  for (const application of data.applications) {
    add(application.id, application.appliedAt, application.name, 'Gửi hồ sơ đăng ký');
    if (application.note)
      add(
        application.id,
        application.appliedAt,
        'Nguyễn Thu Trang',
        'Kết quả xét duyệt ban đầu',
        application.note,
      );
  }
  for (const job of data.assignments) {
    const actor =
      data.profiles.find((p) => p.id === job.collaboratorId)?.name ?? job.collaboratorId;
    add(job.id, job.acceptedAt, actor, 'CTV nhận việc');
    if (job.contact) add(job.id, job.contact.at, actor, 'Đã liên hệ khách', job.contact.note);
    if (job.report) {
      add(
        job.id,
        job.report.at,
        actor,
        'CTV gửi báo cáo kết quả',
        `${job.report.result}: ${job.report.note}`,
      );
      add(job.id, job.report.verifiedAt, 'Nguyễn Thu Trang', 'Admin xác minh kết quả');
    }
  }
  return { ...data, events };
}
