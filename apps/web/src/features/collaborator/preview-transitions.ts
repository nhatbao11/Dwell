import { AppointmentStatus } from '@dwell/types';
import {
  activeAssignment,
  availabilityError,
  COLLABORATION_ADMIN,
  contactAllowed,
  CURRENT_COLLABORATOR_ID,
  RESULTS,
} from './config';
import type { AvailabilityDay, CollaborationData, ContactKind, Verification } from './types';
/** UI simulation only. Production transitions and permission checks belong to apps/api. */
export type CollaborationAction =
  | { type: 'accept' | 'decline'; id: string; note: string }
  | { type: 'contact'; id: string; kind: ContactKind; note: string; callbackAt: string | null }
  | { type: 'propose'; id: string; listingId: string; at: string; note: string }
  | { type: 'result'; id: string; result: string; note: string }
  | { type: 'availability'; days: AvailabilityDay[]; areas: string[] }
  | { type: 'readiness'; ready: boolean }
  | { type: 'application'; id: string; status: 'approved' | 'changes' | 'rejected'; note: string }
  | { type: 'access'; id: string; approved: boolean; note: string }
  | {
      type: 'assign';
      requestId: string;
      profileId: string;
      acceptanceDeadline: string;
      contactDeadline: string;
      note: string;
      replacesId?: string;
    }
  | { type: 'revoke'; id: string; note: string }
  | { type: 'verify'; id: string; verification: Exclude<Verification, 'pending'>; note: string };
export function transitionPreview(
  current: CollaborationData,
  action: CollaborationAction,
  eventId: string,
): { data: CollaborationData; error: string | null } {
  const data = structuredClone(current),
    now = data.snapshot;
  const fail = (error: string) => ({ data: current, error });
  const profile = data.profiles.find((p) => p.id === CURRENT_COLLABORATOR_ID)!;
  const event = (entityId: string, title: string, note: string, admin = false) =>
    data.events.unshift({
      id: `${eventId}-${data.events.length}`,
      entityId,
      title,
      note,
      actor: admin ? COLLABORATION_ADMIN : profile.name,
      at: now,
    });
  const job = 'id' in action ? data.assignments.find((a) => a.id === action.id) : undefined;
  const hasConsent = (requestId: string) =>
    data.requests.some((r) => r.id === requestId && r.consent && r.status === 'open');
  const needReason = () => 'note' in action && action.note.trim().length >= 10;
  switch (action.type) {
    case 'accept':
    case 'decline': {
      if (
        !job ||
        job.collaboratorId !== profile.id ||
        profile.approval !== 'approved' ||
        job.status !== 'pending_acceptance' ||
        job.revoked
      )
        return fail('Công việc không còn ở trạng thái chờ bạn nhận.');
      if (Date.parse(job.acceptanceDeadline) <= Date.parse(now))
        return fail('Đã hết hạn phản hồi. Vui lòng chờ Admin phân công lại.');
      if (action.type === 'decline' && !needReason())
        return fail('Nhập lý do từ chối ít nhất 10 ký tự.');
      const req = data.requests.find((r) => r.id === job.requestId);
      if (!req?.consent || req.status !== 'open')
        return fail('Người thuê chưa đồng ý cho cộng tác viên liên hệ.');
      job.status = action.type === 'accept' ? 'active' : 'declined';
      job.acceptedAt = action.type === 'accept' ? now : null;
      job.endedAt = action.type === 'decline' ? now : null;
      event(job.id, action.type === 'accept' ? 'CTV nhận việc' : 'CTV từ chối', action.note);
      break;
    }
    case 'contact': {
      if (
        !job ||
        !contactAllowed(job, profile) ||
        !hasConsent(job.requestId) ||
        job.status !== 'active'
      )
        return fail('Bạn chưa có quyền cập nhật liên hệ cho công việc này.');
      if (!needReason()) return fail('Nhập ghi chú liên hệ ít nhất 10 ký tự.');
      if (
        action.kind === 'callback' &&
        (!action.callbackAt ||
          !Number.isFinite(Date.parse(action.callbackAt)) ||
          Date.parse(action.callbackAt) <= Date.parse(now))
      )
        return fail('Chọn thời gian liên hệ lại sau thời điểm hiện tại của mẫu.');
      job.contact = {
        kind: action.kind,
        note: action.note.trim(),
        callbackAt: action.kind === 'callback' ? action.callbackAt : null,
        at: now,
      };
      job.progress =
        action.kind === 'contacted'
          ? 'contacted'
          : action.kind === 'callback'
            ? 'follow_up'
            : 'contacting';
      if (action.kind === 'no_need') {
        job.status = 'pending_verification';
        job.report = {
          result: 'Khách không còn nhu cầu',
          note: action.note.trim(),
          at: now,
          verification: 'pending',
          adminNote: '',
          verifiedAt: null,
        };
      }
      event(job.id, 'Cập nhật liên hệ', `${action.kind}: ${action.note.trim()}`);
      break;
    }
    case 'propose': {
      if (
        !job ||
        !contactAllowed(job, profile) ||
        !hasConsent(job.requestId) ||
        job.status !== 'active'
      )
        return fail('Chỉ đề xuất lịch cho công việc đã nhận và đang thực hiện.');
      if (job.contact?.kind !== 'contacted' && job.contact?.kind !== 'callback')
        return fail('Ghi nhận đã liên hệ khách trước khi đề xuất lịch.');
      const at = Date.parse(action.at);
      if (!Number.isFinite(at) || at <= Date.parse(now))
        return fail('Giờ xem phải sau thời điểm hiện tại của dữ liệu mẫu.');
      if (!/^LST-[A-Z0-9-]+$/.test(action.listingId))
        return fail('Nhập mã tin đăng hợp lệ, ví dụ LST-000902.');
      const conflict = data.viewings.some((v) => {
        const other = data.assignments.find((a) => a.id === v.assignmentId);
        return (
          other?.collaboratorId === profile.id &&
          activeAssignment(other) &&
          v.status !== AppointmentStatus.CANCELLED &&
          Math.abs(Date.parse(v.at) - at) < 3600000
        );
      });
      if (conflict) return fail('Lịch bị trùng hoặc cách lịch dẫn khách khác dưới 60 phút.');
      const req = data.requests.find((r) => r.id === job.requestId)!;
      const id = `APT-${eventId.slice(0, 8).toUpperCase()}`;
      data.viewings.unshift({
        id,
        assignmentId: job.id,
        listingId: action.listingId,
        area: req.areas.join(', '),
        at: action.at,
        status: AppointmentStatus.PENDING,
        tenantConfirmed: false,
        landlordConfirmed: false,
        result: null,
        note: action.note.trim(),
        reportedAt: null,
        verification: null,
      });
      job.progress = 'visit_scheduled';
      event(job.id, 'Đề xuất lịch dẫn khách', `${id} · ${action.at}`);
      break;
    }
    case 'result': {
      const viewing = data.viewings.find((v) => v.id === action.id);
      const assignment = data.assignments.find((a) => a.id === viewing?.assignmentId);
      if (
        !viewing ||
        !assignment ||
        !contactAllowed(assignment, profile) ||
        !hasConsent(assignment.requestId) ||
        !['active', 'pending_verification'].includes(assignment.status)
      )
        return fail('Bạn không có quyền cập nhật kết quả buổi xem này.');
      if (
        Date.parse(viewing.at) > Date.parse(now) ||
        !viewing.tenantConfirmed ||
        !viewing.landlordConfirmed ||
        viewing.status === AppointmentStatus.CANCELLED
      )
        return fail('Chỉ ghi kết quả sau giờ hẹn đã được cả hai bên xác nhận.');
      if (viewing.verification === 'verified')
        return fail('Kết quả đã xác minh, không thể chỉnh sửa.');
      if (!RESULTS.includes(action.result) || !needReason())
        return fail('Chọn kết quả và nhập mô tả ít nhất 10 ký tự.');
      viewing.result = action.result;
      viewing.note = action.note.trim();
      viewing.reportedAt = now;
      viewing.verification = 'pending';
      viewing.status = AppointmentStatus.COMPLETED;
      assignment.status = 'pending_verification';
      assignment.progress = 'outcome_recorded';
      assignment.report = {
        result: action.result,
        note: action.note.trim(),
        at: now,
        verification: 'pending',
        adminNote: '',
        verifiedAt: null,
      };
      event(
        assignment.id,
        'CTV gửi báo cáo kết quả',
        `${viewing.id} · ${action.result}: ${action.note.trim()}`,
      );
      break;
    }
    case 'availability': {
      if (profile.approval !== 'approved') return fail('Quyền cộng tác viên đang tạm ngừng.');
      const error = availabilityError(action.days, action.areas);
      if (error) return fail(error);
      profile.availability = action.days;
      profile.areas = action.areas;
      profile.updatedAt = now;
      event(profile.id, 'Cập nhật lịch sẵn sàng', action.areas.join(', '));
      break;
    }
    case 'readiness': {
      if (profile.approval !== 'approved') return fail('Quyền cộng tác viên đang tạm ngừng.');
      profile.ready = action.ready;
      event(
        profile.id,
        'Cập nhật trạng thái nhận việc',
        action.ready ? 'Sẵn sàng' : 'Tạm không nhận việc mới',
      );
      break;
    }
    case 'application': {
      const app = data.applications.find((a) => a.id === action.id);
      if (!app || !['pending', 'changes'].includes(app.status))
        return fail('Hồ sơ không còn chờ xét duyệt.');
      if (!needReason()) return fail('Nhập nhận xét xét duyệt ít nhất 10 ký tự.');
      if (action.status === 'approved') {
        const error = availabilityError(app.availability, app.areas);
        if (error) return fail(error);
        const id = `CTV-${eventId.slice(0, 6).toUpperCase()}`;
        data.profiles.push({
          id,
          userId: `USR-${eventId.slice(0, 8)}`,
          name: app.name,
          phone: app.phone,
          areas: app.areas,
          approval: 'approved',
          ready: false,
          activatedAt: now,
          availability: app.availability,
          updatedAt: now,
        });
        app.collaboratorId = id;
      }
      app.status = action.status;
      app.note = action.note.trim();
      event(app.id, 'Xét duyệt hồ sơ', `${action.status}: ${action.note.trim()}`, true);
      break;
    }
    case 'access': {
      const p = data.profiles.find((p) => p.id === action.id);
      if (!p || !needReason()) return fail('Nhập lý do thay đổi quyền ít nhất 10 ký tự.');
      p.approval = action.approved ? 'approved' : 'suspended';
      if (!action.approved) p.ready = false;
      event(
        p.id,
        action.approved ? 'Khôi phục quyền' : 'Tạm ngừng quyền CTV',
        action.note.trim(),
        true,
      );
      break;
    }
    case 'assign': {
      const req = data.requests.find((r) => r.id === action.requestId),
        p = data.profiles.find((p) => p.id === action.profileId);
      if (!req?.consent || req.status !== 'open') return fail('Nhu cầu chưa có đồng ý liên hệ.');
      if (!p || p.approval !== 'approved' || !p.ready)
        return fail('Chọn CTV đã phê duyệt và sẵn sàng nhận việc.');
      if (!req.areas.some((a) => p.areas.includes(a)))
        return fail('CTV chưa đăng ký hỗ trợ khu vực này.');
      if (availabilityError(p.availability, p.areas))
        return fail('CTV chưa có lịch sẵn sàng hợp lệ.');
      const accept = Date.parse(action.acceptanceDeadline),
        contact = Date.parse(action.contactDeadline);
      if (
        !Number.isFinite(accept) ||
        !Number.isFinite(contact) ||
        accept <= Date.parse(now) ||
        contact <= accept
      )
        return fail('Hạn nhận việc phải ở tương lai; hạn liên hệ phải sau hạn nhận việc.');
      const existing = data.assignments.find((a) => a.requestId === req.id && activeAssignment(a));
      if (existing && (!action.replacesId || existing.id !== action.replacesId))
        return fail('Nhu cầu đã có phân công còn hiệu lực.');
      if (action.replacesId) {
        if (!existing || !needReason() || existing.collaboratorId === p.id)
          return fail('Chọn CTV khác và nhập lý do chuyển giao ít nhất 10 ký tự.');
        existing.status = 'cancelled';
        existing.revoked = true;
        existing.endedAt = now;
        event(existing.id, 'Thu hồi để chuyển giao', action.note.trim(), true);
      }
      const id = `ASG-${eventId.slice(0, 8).toUpperCase()}`;
      data.assignments.unshift({
        id,
        requestId: req.id,
        collaboratorId: p.id,
        assignedAt: now,
        acceptanceDeadline: action.acceptanceDeadline,
        contactDeadline: action.contactDeadline,
        acceptedAt: null,
        endedAt: null,
        status: 'pending_acceptance',
        progress: 'not_contacted',
        adminNote: action.note.trim(),
        contact: null,
        report: null,
        revoked: false,
      });
      event(id, 'Admin phân công', `${p.id} · ${action.note.trim()}`, true);
      break;
    }
    case 'revoke': {
      if (!job || !activeAssignment(job) || !needReason())
        return fail('Chọn công việc còn hiệu lực và nhập lý do thu hồi ít nhất 10 ký tự.');
      job.revoked = true;
      job.status = 'cancelled';
      job.endedAt = now;
      event(job.id, 'Admin thu hồi phân công', action.note.trim(), true);
      break;
    }
    case 'verify': {
      if (
        !job ||
        job.status !== 'pending_verification' ||
        !job.report ||
        job.report.verification === 'verified' ||
        !needReason()
      )
        return fail('Chọn báo cáo chờ xác minh và nhập nhận xét ít nhất 10 ký tự.');
      if (action.verification === 'verified') {
        const request = data.requests.find((r) => r.id === job.requestId);
        if (request) request.status = 'closed';
      }
      job.report.verification = action.verification;
      job.report.adminNote = action.note.trim();
      job.report.verifiedAt = action.verification === 'verified' ? now : null;
      job.status = action.verification === 'verified' ? 'completed' : 'active';
      job.endedAt = action.verification === 'verified' ? now : null;
      data.viewings.forEach((v) => {
        if (v.assignmentId === job.id && v.result && v.verification !== 'verified')
          v.verification = action.verification;
      });
      event(job.id, 'Admin xử lý xác minh', `${action.verification}: ${action.note.trim()}`, true);
      break;
    }
  }
  return { data, error: null };
}
