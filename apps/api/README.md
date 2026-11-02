# 🚀 Dwell Backend API (`apps/api`)

Backend RESTful API trung tâm của nền tảng **Dwell**, chịu trách nhiệm xử lý toàn bộ nghiệp vụ cốt lõi, cơ sở dữ liệu địa lý PostGIS, giao dịch đặt cọc - hợp đồng - hóa đơn, và cung cấp API chuẩn mực cho cả **Web Portal (`apps/web`)** lẫn **Mobile App (`apps/mobile`)**.

---

## 🛠️ Công Nghệ & Kiến Trúc (Technology Stack)

| Thành phần | Công nghệ / Thư viện | Vai trò |
|---|---|---|
| **Core Framework** | [NestJS](https://nestjs.com/) (v10+) | Kiến trúc Enterprise Modular, Dependency Injection, Controller - Service - Repository pattern |
| **Runtime & Language** | Node.js (LTS v20+) + TypeScript (Strict Mode) | Môi trường thực thi type-safe đồng bộ toàn monorepo |
| **Cơ sở dữ liệu** | PostgreSQL 16+ với extension **PostGIS** | Lưu trữ quan hệ ACID & truy vấn vị trí không gian địa lý (latitude, longitude, bán kính km) |
| **ORM** | [Prisma ORM](https://www.prisma.io/) (v5+) | Type-safe Database Client, Migrations, Transactions |
| **Xác thực & Bảo mật** | JWT (Access Token 15m + Refresh Token 7d), Passport.js, Bcrypt | Xác thực đa nền tảng không trạng thái (Stateless Auth) |
| **Cache & Task Queue** | Redis 7+ + [BullMQ](https://docs.bullmq.io/) | Xử lý hàng đợi nền (nhắc hạn hóa đơn, gửi OTP qua SMS/ZNS, resize & watermark hình ảnh) |
| **Realtime** | Socket.io / NestJS WebSockets Gateway | Cập nhật tức thì trạng thái phòng, đặt lịch hẹn, chat trao đổi |
| **Tài liệu hóa API** | `@nestjs/swagger` (OpenAPI v3) | Tự động sinh giao diện tài liệu tương tác tại `/api/docs` |
| **Validation** | `class-validator` + `class-transformer` | Kiểm định chặt chẽ dữ liệu đầu vào DTO |

---

## 📁 Cấu Trúc Thư Mục Tiêu Chuẩn (Project Structure)

```text
apps/api/
├── src/
│   ├── common/                       # Các thành phần dùng chung toàn API
│   │   ├── decorators/               # Custom decorators (@CurrentUser, @Roles, @Public)
│   │   ├── filters/                  # Global Exception Filters (AllExceptionsFilter)
│   │   ├── guards/                   # JwtAuthGuard, RolesGuard (RBAC)
│   │   ├── interceptors/             # TransformResponseInterceptor, LoggingInterceptor
│   │   ├── interfaces/               # ApiResponse, PaginationMeta
│   │   └── pagination/               # DTOs & hàm hỗ trợ phân trang
│   ├── config/                       # Load cấu hình môi trường (.env validation)
│   ├── database/                     # PrismaService, PostGIS raw query extensions, Seeder
│   ├── modules/                      # Các Feature Modules nghiệp vụ (Domain-Driven)
│   │   ├── auth/                     # Đăng ký, đăng nhập OTP/Password, refresh token
│   │   ├── users/                    # Quản lý tài khoản, CCCD định danh, avatar
│   │   ├── properties/               # Khu trọ, tiện ích, tọa độ PostGIS Point
│   │   ├── rooms/                    # Phòng trọ, giá thuê, diện tích, trạng thái
│   │   ├── appointments/             # Lịch hẹn xem phòng giữa Tenant & Landlord
│   │   ├── contracts/                # Hợp đồng thuê trọ điện tử (ACID Transactions)
│   │   ├── invoices/                 # Hóa đơn định kỳ, tiền điện nước, sinh mã VietQR
│   │   ├── industrial-zones/         # Danh mục KCN & API tìm kiếm bán kính km
│   │   ├── workforce-housing/        # Phân hệ đặt phòng công nhân KCN (Giai đoạn 2)
│   │   └── notifications/            # Push notification (FCM/Expo) & WebSocket events
│   ├── app.module.ts                 # Root Module liên kết các phân hệ
│   └── main.ts                       # Entry point, cấu hình Swagger, CORS, ValidationPipe
├── prisma/
│   ├── schema.prisma                 # Schema cơ sở dữ liệu định nghĩa thực thể & index
│   └── seed.ts                       # Dữ liệu mẫu (KCN VSIP, phòng mẫu, tài khoản test)
├── test/                             # Unit tests & E2E tests (Jest)
├── AGENTS.md                         # Quy chuẩn lập trình & hướng dẫn cho AI Agents
├── package.json                      # Cấu hình dependencies & scripts của API
└── README.md                         # Tài liệu giới thiệu & hướng dẫn API
```

---

## 🌐 Quy Chuẩn RESTful API & Chuẩn Phản Hồi

Mọi endpoint đều có tiền tố `/api/v1/...` và bắt buộc trả về payload chuẩn:

### 1. Phản hồi thành công (Standard Success)
```json
{
  "success": true,
  "data": { ... },
  "message": "Thao tác thành công",
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 128,
    "total_pages": 7
  }
}
```

### 2. Phản hồi lỗi (Standard Error)
```json
{
  "success": false,
  "error": {
    "code": "ROOM_ALREADY_RESERVED",
    "message": "Phòng trọ này vừa được đặt cọc bởi khách hàng khác.",
    "timestamp": "2026-11-02T10:00:00.000Z"
  }
}
```

---

## 🚦 Quy Tắc Concurrency & An Toàn Giao Dịch

1. **Double-Booking Prevention:** Thao tác chuyển đổi trạng thái phòng (`AVAILABLE` -> `RESERVED` -> `OCCUPIED`) bắt buộc nằm trong Prisma Transaction với `isolationLevel: Prisma.TransactionIsolationLevel.Serializable` hoặc điều kiện `WHERE status = 'AVAILABLE'`.
2. **PostGIS Spatial Queries:** Truy vấn phòng trọ quanh vị trí địa lý phải sử dụng hàm `ST_DWithin` kết hợp với index không gian `GIST` để đảm bảo độ trễ phản hồi < 50ms ngay cả khi có hàng chục nghìn điểm dữ liệu.
3. **Stateless JWT Auth:** Token không lưu state trên Server bộ nhớ; Refresh Token được hash và lưu trong database cùng danh sách thiết bị để hỗ trợ thu hồi token từ xa khi cần.

---

## 💻 Hướng Dẫn Phát Triển (Development Setup)

```bash
# 1. Chạy từ thư mục gốc Monorepo
npm run dev:api

# Hoặc chạy trực tiếp từ thư mục apps/api
cd apps/api
npm run start:dev

# 2. Truy cập Swagger UI
http://localhost:4000/api/docs
```
