import type { FeedbackSubmission } from './types';
export const FEEDBACK_CATEGORIES = {
  listing: 'Tin đăng & nhà trọ',
  appointment: 'Lịch hẹn & thuê phòng',
  contact: 'Liên hệ & trao đổi',
  transaction: 'Giao dịch & đặt cọc',
  account: 'Tài khoản & kỹ thuật',
  review: 'Đánh giá & góp ý',
  safety: 'An toàn & vi phạm',
  other: 'Khác',
};
export const USER_FEEDBACK_STATES = {
  new: 'Đã tiếp nhận',
  in_progress: 'Đang xử lý',
  waiting_for_user: 'Cần bổ sung thông tin',
  resolved: 'Đã giải quyết',
  closed: 'Đã đóng',
};
export const CATEGORY_HINTS = {
  listing: 'Giá thuê, hình ảnh, diện tích, tiện ích hoặc tình trạng phòng không chính xác.',
  appointment: 'Thay đổi lịch, hủy lịch hoặc vấn đề trong buổi xem phòng.',
  contact: 'Không liên hệ được hoặc gặp vấn đề khi trao đổi.',
  transaction: 'Chuyển tiền, đặt cọc, xác nhận hoặc đề nghị hoàn tiền.',
  account: 'Đăng nhập, hồ sơ, lỗi hiển thị hoặc tính năng.',
  review: 'Chia sẻ trải nghiệm và đề xuất cải thiện DWELL.',
  safety: 'Dấu hiệu giả mạo, quấy rối hoặc hành vi đáng ngờ.',
  other: 'Vấn đề chưa thuộc các nhóm trên.',
};
export function feedbackIdentity(session: { id: string; name: string } | null) {
  return session
    ? {
        id:
          session.id === 'nguoi-thue@dwell.demo'
            ? 'USR-000204'
            : session.id === 'chu-nha@dwell.demo'
              ? 'USR-000233'
              : session.id,
        name: session.name,
      }
    : null;
}
export function validateFeedback(input: FeedbackSubmission) {
  const errors: Record<string, string> = {};
  if (!Object.hasOwn(FEEDBACK_CATEGORIES, input.category))
    errors.category = 'Vui lòng chọn nhóm phản hồi.';
  if (input.subject.trim().length < 10 || input.subject.trim().length > 150)
    errors.subject = 'Tiêu đề cần từ 10 đến 150 ký tự.';
  if (input.description.trim().length < 20 || input.description.trim().length > 5000)
    errors.description = 'Mô tả cần từ 20 đến 5.000 ký tự.';
  if (!input.consent) errors.consent = 'Vui lòng xác nhận trước khi gửi.';
  if (input.expected.length > 2000) errors.expected = 'Mong muốn hỗ trợ tối đa 2.000 ký tự.';
  return errors;
}
export function feedbackDate(value: string, clock = true) {
  const date = new Date(value);
  const day = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
  return clock
    ? `${day} · ${new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date)}`
    : day;
}
