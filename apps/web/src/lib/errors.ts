const ERROR_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: 'Phiên hết hạn. Hãy đăng nhập lại.',
  FORBIDDEN: 'Bạn chưa có quyền thao tác.',
  NOT_FOUND: 'Không tìm thấy nội dung.',
  ROOM_NOT_FOUND: 'Tin không còn hiển thị.',
  ROOM_ALREADY_RESERVED: 'Phòng vừa được giữ chỗ.',
  VALIDATION_ERROR: 'Kiểm tra các mục báo lỗi.',
  RATE_LIMIT_EXCEEDED: 'Thao tác quá nhanh. Đợi một lát.',
  CLIPBOARD_UNAVAILABLE: 'Không sao chép được liên kết.',
  INVALID_CREDENTIALS: 'Email hoặc mật khẩu chưa đúng.',
  EMAIL_ALREADY_EXISTS: 'Email đã được đăng ký.',
  INVALID_RESET_TOKEN: 'Liên kết đặt lại đã hết hiệu lực.',
  INVALID_REFRESH_TOKEN: 'Phiên hết hạn. Hãy đăng nhập lại.',
  EMAIL_NOT_FOUND: 'Email chưa được đăng ký.',
  ACCOUNT_UNAVAILABLE: 'Tài khoản đang bị khóa.',
  INVALID_CURRENT_PASSWORD: 'Mật khẩu hiện tại chưa đúng.',
  PASSWORD_UNCHANGED: 'Mật khẩu mới phải khác mật khẩu cũ.',
  REAUTHENTICATION_REQUIRED: 'Mật khẩu xác nhận chưa đúng.',
  LAST_ACTIVE_ADMIN: 'Cần giữ ít nhất một quản trị viên.',
  SELF_ADMIN_CHANGE: 'Không thể tự đổi quyền hoặc khóa.',
  USE_ACCOUNT_STATUS: 'Hãy đổi vai trò hoặc khóa tài khoản.',
  ACCOUNT_CONVERSION_CONFIRMATION: 'Nhập đúng email để đổi vai trò.',
};

const STATUS_CODES: Record<number, string> = {
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  429: 'RATE_LIMIT_EXCEEDED',
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Only allow known messages; never expose server messages, stack traces or request data. */
export function getErrorMessage(error: unknown, fallback = 'Có lỗi. Vui lòng thử lại.'): string {
  if (!isRecord(error)) return fallback;
  if (error.name === 'AbortError') return 'Thao tác đã được hủy.';
  if (typeof error.status === 'number' && error.status >= 500) return fallback;
  const detail = isRecord(error.error) ? error.error : error;
  if (typeof detail.code === 'string' && Object.hasOwn(ERROR_MESSAGES, detail.code))
    return ERROR_MESSAGES[detail.code];
  if (typeof error.status === 'number') {
    const code = STATUS_CODES[error.status];
    if (code) return ERROR_MESSAGES[code];
  }
  return fallback;
}
