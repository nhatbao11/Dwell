export enum UserRole {
  TENANT = 'TENANT',
  LANDLORD = 'LANDLORD',
  ADMIN = 'ADMIN',
  COLLABORATOR = 'COLLABORATOR',
}

export enum RoomStatus {
  AVAILABLE = 'AVAILABLE',     // Còn trống, sẵn sàng cho thuê
  RESERVED = 'RESERVED',       // Đã được đặt cọc giữ chỗ
  OCCUPIED = 'OCCUPIED',       // Đang có người ở
  MAINTENANCE = 'MAINTENANCE', // Đang sửa chữa / bảo trì
}

export enum PropertyType {
  COMMERCIAL_SPACE = 'COMMERCIAL_SPACE', // Mặt bằng kinh doanh
  BOARDING_HOUSE = 'BOARDING_HOUSE', // Dãy nhà trọ truyền thống
  MINI_APARTMENT = 'MINI_APARTMENT', // Chung cư mini
  APARTMENT = 'APARTMENT',           // Căn hộ dịch vụ / Chung cư
  VILLA = 'VILLA',                  // Villa
  MANSION = 'MANSION',              // Biệt thự
  DORMITORY = 'DORMITORY',           // Ký túc xá (ở theo giường/bunk bed)
  SHARED_HOUSE = 'SHARED_HOUSE',     // Nhà nguyên căn ở ghép
}

export enum AppointmentStatus {
  PENDING = 'PENDING',                       // Chờ xác nhận lần đầu
  RESCHEDULE_PROPOSED = 'RESCHEDULE_PROPOSED', // Đề xuất đổi lịch, chờ xác nhận
  CONFIRMED = 'CONFIRMED',                   // Đã xác nhận lịch
  DECLINED = 'DECLINED',                     // Đã từ chối đề xuất
  CANCELLED = 'CANCELLED',                   // Đã hủy lịch
  COMPLETED = 'COMPLETED',                   // Đã hoàn thành xem phòng
}

export enum ContractStatus {
  DRAFT = 'DRAFT',           // Dự thảo hợp đồng
  ACTIVE = 'ACTIVE',         // Hợp đồng đang có hiệu lực
  EXPIRED = 'EXPIRED',       // Hợp đồng đã hết hạn
  TERMINATED = 'TERMINATED', // Chấm dứt trước thời hạn
}

export enum InvoiceStatus {
  UNPAID = 'UNPAID',   // Chưa thanh toán
  PAID = 'PAID',       // Đã thanh toán
  OVERDUE = 'OVERDUE', // Quá hạn thanh toán
}

export enum WorkforceRequestStatus {
  DRAFT = 'DRAFT',         // Doanh nghiệp đang tạo yêu cầu
  SEARCHING = 'SEARCHING', // Đang tìm kiếm & gom cụm phòng
  ALLOCATED = 'ALLOCATED', // Đã bố trí đủ chỗ ở
  CLOSED = 'CLOSED',       // Đã đóng yêu cầu
}
