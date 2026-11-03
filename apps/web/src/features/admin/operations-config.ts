import type { ServicePackage } from './operations-types';
export const AUDIENCES = { landlord: 'Bên cho thuê', tenant: 'Bên đi thuê' };
export const PACKAGE_STATES = {
  draft: 'Bản nháp',
  active: 'Đang cung cấp',
  stopped: 'Ngừng cung cấp',
};
export const BENEFITS = {
  listing: 'Lượt đăng tin',
  featured: 'Lượt tin nổi bật',
  consultation: 'Lượt tư vấn',
  support: 'Lượt hỗ trợ',
};
export const PAYMENT_STATES = {
  paid: 'Đã thanh toán',
  pending: 'Chờ thanh toán',
  verifying: 'Đang xác minh',
  reconcile: 'Cần đối soát',
  expired: 'Hết hạn',
  cancelled: 'Đã hủy',
};
export const ACTIVATION_STATES = {
  active: 'Đã kích hoạt',
  pending: 'Chưa kích hoạt',
  processing: 'Đang kích hoạt',
  error: 'Kích hoạt lỗi',
  none: 'Không áp dụng',
};
export const ISSUANCE_STATES = {
  scheduled: 'Chờ đến lịch',
  sending: 'Đang gửi yêu cầu',
  waiting: 'Chờ phản hồi',
  unissued: 'Chưa phát hành',
  issued: 'Đã phát hành',
  error: 'Phát hành lỗi',
};
export const FEEDBACK_STATES = {
  new: 'Mới tiếp nhận',
  in_progress: 'Đang xử lý',
  waiting_for_user: 'Chờ người dùng bổ sung',
  resolved: 'Đã giải quyết',
  closed: 'Đã đóng',
};
export const PRIORITIES = { low: 'Thấp', normal: 'Bình thường', high: 'Cao', urgent: 'Khẩn cấp' };
export const CATEGORIES = {
  listing: 'Tin đăng & nhà trọ',
  appointment: 'Lịch hẹn & thuê phòng',
  contact: 'Liên hệ & trao đổi',
  transaction: 'Giao dịch & thanh toán',
  account: 'Tài khoản & kỹ thuật',
  review: 'Đánh giá & góp ý',
  safety: 'An toàn & vi phạm',
  other: 'Khác',
};
export const OUTCOMES = {
  unknown: 'Chưa xác định',
  success: 'Thành công',
  unsuccessful: 'Chưa thành công',
};
export const REVIEW_GROUPS = [
  'Loại hình và vị trí',
  'Thông tin căn nhà',
  'Hình ảnh và video',
  'Giá thuê và chi phí',
  'Điều kiện thuê',
  'Thông tin liên hệ',
];
export function emptyPackage(): ServicePackage {
  return {
    id: '',
    name: '',
    reference: '',
    audience: 'landlord',
    group: '',
    description: '',
    free: false,
    price: 0,
    duration: 30,
    startsOn: '',
    endsOn: '',
    benefits: [
      { id: 'benefit-1', kind: 'listing', quantity: 0, days: 30, condition: '', description: '' },
    ],
    once: false,
    conditions: '',
    displayName: '',
    badge: '',
    details: '',
    highlights: [''],
    order: 0,
    status: 'draft',
  };
}
export function packageChecks(p: ServicePackage) {
  const allowed = p.audience === 'landlord' ? ['listing', 'featured'] : ['consultation', 'support'];
  const groups =
    p.audience === 'landlord'
      ? ['Đăng tin', 'Tin nổi bật', 'Quản lý nhiều tin']
      : ['Tìm phòng', 'Tư vấn thuê nhà', 'Hỗ trợ sau thuê'];
  return [
    ['Đã nhập tên gói', p.name.trim().length > 0 && p.name.length <= 100],
    ['Đã chọn đối tượng', ['landlord', 'tenant'].includes(p.audience)],
    ['Đã chọn nhóm dịch vụ', groups.includes(p.group)],
    ['Giá bán hợp lệ', p.free ? p.price === 0 : Number.isFinite(p.price) && p.price > 0],
    [
      'Thời hạn và lịch cung cấp hợp lệ',
      Number.isInteger(p.duration) &&
        p.duration >= 0 &&
        (!p.endsOn || !p.startsOn || p.endsOn >= p.startsOn),
    ],
    ['Có ít nhất một quyền lợi', p.benefits.length > 0],
    [
      'Các quyền lợi có số lượng hợp lệ',
      p.benefits.length > 0 &&
        p.benefits.every(
          (b) =>
            allowed.includes(b.kind) &&
            Number.isInteger(b.quantity) &&
            b.quantity > 0 &&
            (!['listing', 'featured'].includes(b.kind) || (Number.isInteger(b.days) && b.days > 0)),
        ),
    ],
    [
      'Không có lỗi cấu hình chưa xử lý',
      Number.isInteger(p.order) &&
        p.order >= 0 &&
        p.description.length <= 200 &&
        p.highlights.length <= 5,
    ],
  ] as [string, boolean][];
}
export function dueDate(occurredAt: string | null) {
  return occurredAt ? new Date(new Date(occurredAt).getTime() + 5 * 86400000).toISOString() : null;
}
export function inPeriod(value: string, snapshot: string, days: number) {
  const v = Date.parse(value),
    end = Date.parse(snapshot);
  return v <= end && (!days || v >= end - days * 86400000);
}
export function exportCsv(filename: string, rows: (string | number)[][]) {
  const safe = (v: string | number) => {
    const s = String(v);
    return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  };
  const csv =
    '\uFEFF' +
    rows.map((row) => row.map((v) => `"${safe(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
