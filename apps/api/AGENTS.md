# 📜 AGENTS.md - Quy Tắc Phát Triển Backend API (`apps/api`)

Tài liệu này là **kim chỉ nam bắt buộc (Invariable Rules)** dành riêng cho AI Agents và kỹ sư phần mềm khi triển khai mã nguồn, module hoặc cơ sở dữ liệu tại thư mục `apps/api`.

---

## 1. NGUYÊN TẮC THIẾT KẾ BẤT BIẾN (INVARIABLE BACKEND RULES)

### Quy tắc 1: Headless API First - Tuyệt đối không phục vụ riêng một Client
- Mọi endpoint phải là RESTful API độc lập, tiền tố `/api/v1/`.
- Không viết logic phụ thuộc vào session của trình duyệt hoặc cookie riêng của Next.js.
- Cả Web Portal và Mobile App (iOS/Android) phải sử dụng chung 1 tập endpoint và nhận cùng 1 cấu trúc JSON.

### Quy tắc 2: Chuẩn phản hồi nhất quán (Response Standard)
- Mọi Controller phải trả về dữ liệu được bọc qua Interceptor chuẩn:
  - Thành công: `{ success: true, data: ..., message?: string, meta?: PaginationMeta }`.
  - Thất bại: Bắt buộc ném `HttpException` (hoặc custom exception kế thừa từ đó) để Global Exception Filter format về:
    `{ success: false, error: { code: string, message: string, details?: any } }`.
- Tuyệt đối không trả về `null` hoặc dữ liệu mộc không có trường `success`.

### Quy tắc 3: Toàn vẹn giao dịch (ACID & Concurrency Control)
- Đặt cọc phòng (`RESERVED`), duyệt hợp đồng (`ACTIVE`), tạo hóa đơn tháng (`MonthlyInvoice`) và thanh toán hóa đơn (`PAID`) **bắt buộc** phải dùng `prisma.$transaction`.
- Phải có điều kiện `status = 'AVAILABLE'` khi đặt cọc để chống double-booking tuyệt đối. Không được đọc trạng thái trước rồi update sau mà không có khóa hoặc điều kiện WHERE tương tranh.

### Quy tắc 4: Tọa độ địa lý PostGIS
- Bảng `properties` và `industrial_zones` phải lưu tọa độ địa lý chuẩn PostGIS `geometry(Point, 4326)`.
- Khi tìm kiếm theo bán kính:
  ```sql
  ST_DWithin(
    location,
    ST_SetSRID(ST_MakePoint(:longitude, :latitude), 4326)::geography,
    :radiusInMeters
  )
  ```
- Luôn đảm bảo index không gian `CREATE INDEX idx_properties_location ON properties USING GIST (location)`.

### Quy tắc 5: Bảo mật & Phân quyền RBAC (Role-Based Access Control)
- Mọi endpoint nhạy cảm phải được bảo vệ bởi:
  - `@UseGuards(JwtAuthGuard, RolesGuard)`
  - `@Roles(Role.LANDLORD, Role.ADMIN)`
- Chủ trọ (`LANDLORD`) chỉ được quyền chỉnh sửa, xem thông tin phòng/hóa đơn thuộc sở hữu của chính mình (`property.landlord_id === currentUser.id`).
- Người thuê (`TENANT`) chỉ được xem hợp đồng và hóa đơn do chính mình đứng tên.

---

## 2. QUY ƯỚC ĐẶT TÊN & CODE STYLE (BACKEND SPECIFIC)

- **Ngôn ngữ:** TypeScript (Strict Mode). Cấm sử dụng `any` trừ trường hợp ngoại lệ có comment giải thích rõ lý do.
- **Tập tin:**
  - Modules: `*.module.ts`
  - Controllers: `*.controller.ts`
  - Services: `*.service.ts`
  - DTOs: `*.dto.ts` (vd: `create-room.dto.ts`, `filter-properties.dto.ts`)
  - Entities / Interfaces: `*.entity.ts` / `*.interface.ts`
- **Database Tables & Columns (Prisma):**
  - Table: `snake_case` số nhiều qua thuộc tính `@@map("table_names")` (vd: `properties`, `rooms`, `rental_contracts`).
  - Columns: `snake_case` qua `@map("column_name")` (vd: `user_id`, `created_at`, `base_price_monthly`).
- **DTO Validation:**
  - Mọi request body phải có DTO class với decorators từ `class-validator` (vd: `@IsString()`, `@IsNumber()`, `@Min()`, `@IsOptional()`).
  - Sử dụng `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`.

---

## 3. CHECKLIST KIỂM THỬ KHI TẠO MODULE MỚI

Khi tạo một module mới trong `apps/api/src/modules/`:
- [ ] Đã đăng ký module vào `app.module.ts`.
- [ ] Controller có gắn `@ApiTags(...)` và decorators tài liệu Swagger (`@ApiOperation`, `@ApiResponse`).
- [ ] Các endpoint có gắn Guard xác thực và Guard phân quyền phù hợp.
- [ ] Input DTO được validate chặt chẽ, không cho phép nhận trường thừa (`whitelist: true`).
- [ ] Không rò rỉ thông tin nhạy cảm (như `password_hash`, secret keys) trong payload trả về.
- [ ] Các tác vụ gửi email/SMS, xử lý ảnh được đẩy vào BullMQ queue, không chạy blocking trên main event loop.