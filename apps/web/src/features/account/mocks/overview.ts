import 'server-only';
import { AppointmentStatus } from '@dwell/types';
import type { OverviewViewing } from '../types';

// All times describe this fixed sample, not the current user's account activity.
export const OVERVIEW_SNAPSHOT = '2026-11-02T10:15:00+07:00';
export const MOCK_OVERVIEW_VIEWINGS: OverviewViewing[] = [
  {
    id: 'viewing-an-phu',
    roomId: 'can-ho-an-phu',
    ownerName: 'Nguyễn Văn H.',
    scheduledAt: '2026-11-08T15:00:00+07:00',
    status: AppointmentStatus.CONFIRMED,
    timeLabel: 'Chủ nhật, 08/11/2026 · 15:00',
  },
  {
    id: 'viewing-quan-7',
    roomId: 'can-ho-quan-7',
    ownerName: 'Lê Thị Mai',
    scheduledAt: '2026-11-09T10:00:00+07:00',
    status: AppointmentStatus.CONFIRMED,
    timeLabel: 'Thứ hai, 09/11/2026 · 10:00',
  },
  {
    id: 'viewing-ben-thanh',
    roomId: 'studio-ben-thanh',
    ownerName: 'Phạm Quốc Dũng',
    ownerRoleLabel: 'Người được ủy quyền',
    scheduledAt: '2026-11-08T16:30:00+07:00',
    status: AppointmentStatus.PENDING,
    timeLabel: 'Chủ nhật, 08/11/2026 · 16:30',
    proposedChange: { originalTimeLabel: '14:00', proposedTimeLabel: '16:30 cùng ngày' },
  },
  {
    id: 'viewing-metro',
    roomId: 'studio-metro',
    ownerName: 'Phạm Quốc Dũng',
    ownerRoleLabel: 'Người được ủy quyền',
    scheduledAt: '2026-10-25T10:00:00+07:00',
    status: AppointmentStatus.COMPLETED,
    timeLabel: 'Chủ nhật, 25/10/2026 · 10:00',
  },
];
