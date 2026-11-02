const ERROR_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
  NOT_FOUND: 'Nội dung bạn tìm không còn tồn tại.',
  ROOM_NOT_FOUND: 'Tin đăng này không còn tồn tại hoặc đã được gỡ.',
  ROOM_ALREADY_RESERVED: 'Phòng này vừa được giữ chỗ. Bạn hãy chọn phòng khác.',
  VALIDATION_ERROR: 'Vui lòng kiểm tra lại thông tin đã nhập.',
  RATE_LIMIT_EXCEEDED: 'Bạn thao tác quá nhanh. Vui lòng đợi một lát rồi thử lại.',
  CLIPBOARD_UNAVAILABLE: 'Chưa thể sao chép tự động. Bạn có thể sao chép liên kết bên dưới.',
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
export function getErrorMessage(
  error: unknown,
  fallback = 'Đã có lỗi xảy ra. Vui lòng thử lại sau.',
): string {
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
