# DWELL - DỰ ÁN NỀN TẢNG THUÊ TRỌ & CUNG ỨNG CHỖ Ở - LAO ĐỘNG KCN

## 1. TẦM NHÌN VÀ SỨ MỆNH SẢN PHẨM (CORE VISION)
Dwell là nền tảng công nghệ giải quyết bài toán lưu trú và việc làm theo 2 giai đoạn:
- **Giai đoạn 1 (Cốt lõi - B2C/C2C):** Kết nối minh bạch giữa **Chủ trọ (Landlord)** và **Người thuê (Tenant)** (sinh viên, người đi làm). Giải quyết các vấn đề: thông tin ảo, giá cả không minh bạch, hợp đồng & tiền cọc rủi ro, quản lý phòng thủ công.
- **Giai đoạn 2 (Mở rộng - B2B/B2B2C):** Cung cấp giải pháp **Combo Chỗ ở + Nguồn nhân lực cho Khu Công Nghiệp (KCN)**. Hợp tác với các doanh nghiệp, nhà máy giải quyết vấn đề thiếu hụt lao động ngoại tỉnh thông qua cam kết điều kiện ăn ở ổn định, văn minh và chi phí hợp lý.
- **Kênh tiếp cận:** Đa nền tảng bao gồm **Web Portal (chuẩn SEO cho tìm kiếm)** và **Mobile App (iOS/Android cho trải nghiệm người dùng & chủ trọ hàng ngày)**.

---

## 2. QUY TẮC BẤT BIẾN TRONG THIẾT KẾ & PHÁT TRIỂN (INVARIABLE RULES)

### Quy tắc 1: API-First & Tách biệt hoàn toàn (Headless Backend)
- Không được viết logic nghiệp vụ bị phụ thuộc riêng vào một client cụ thể (như Server Actions chỉ phục vụ Next.js).
- Tất cả nghiệp vụ lõi (Auth, Tìm kiếm, Đặt phòng, Hợp đồng, Hóa đơn, Quản lý KCN) phải nằm trong **Backend RESTful API** độc lập (`/api/v1/...`).
- API phải có tài liệu tự động qua **Swagger / OpenAPI** để đội ngũ Web và Mobile App có thể phát triển song song.

### Quy tắc 2: Tương thích Mobile-First
- Payload của API phải được tối ưu, gọn nhẹ, có phân trang (Pagination: cursor-based hoặc limit-offset).
- Không trả về toàn bộ dữ liệu lớn một lần; tách biệt endpoints danh sách (summary list) và chi tiết (detailed view).
- Xác thực người dùng (Authentication) sử dụng **JWT (Access Token + Refresh Token)** để hoạt động bình đẳng trên Web, iOS, Android.

### Quy tắc 3: Dữ liệu vị trí địa lý (Geospatial) là trọng tâm
- Mọi dữ liệu khu trọ (`Property`) và Khu công nghiệp (`IndustrialZone`) bắt buộc phải lưu trữ tọa độ địa lý chuẩn (`latitude`, `longitude`) sử dụng **PostgreSQL PostGIS**.
- Luôn ưu tiên hỗ trợ tìm kiếm theo bán kính: *"Tìm phòng trọ trong bán kính X km quanh KCN / Trường học"*.

### Quy tắc 4: Tính toàn vẹn giao dịch (ACID & Concurrency Control)
- Việc đặt cọc, đổi trạng thái phòng (`AVAILABLE`, `RESERVED`, `OCCUPIED`), và tạo hóa đơn phải luôn được thực thi trong Database Transaction.
- Tránh tuyệt đối tình trạng double-booking (2 người cùng cọc 1 phòng cùng một thời điểm).

### Quy tắc 5: Thiết kế phân quyền linh hoạt (RBAC - Role-Based Access Control)
Hệ thống phải hỗ trợ tối thiểu 4 nhóm quyền chính:
1. `TENANT`: Người tìm trọ, thuê trọ, công nhân.
2. `LANDLORD`: Chủ dãy trọ, chủ căn hộ, quản lý nhà trọ.
3. `ENTERPRISE_HR`: Bộ phận nhân sự / Ban quản lý KCN đặt phòng số lượng lớn cho công nhân.
4. `ADMIN`: Quản trị viên hệ thống Dwell (kiểm duyệt tin, giải quyết tranh chấp).

---

## 3. CẤU TRÚC KỸ THUẬT TIÊU CHUẨN (STANDARD TECH STACK)
- **Monorepo Structure:**
  - `apps/api`: NestJS (REST API, WebSocket, Prisma/PostgreSQL, Redis, BullMQ) - Xem chi tiết tại [apps/api/AGENTS.md](file:///home/bao/Documents/Dwell/apps/api/AGENTS.md)
  - `apps/web`: Next.js (App Router, TailwindCSS v4, Leaflet/Mapbox) - Xem chi tiết tại [apps/web/AGENTS.md](file:///home/bao/Documents/Dwell/apps/web/AGENTS.md)
  - `apps/mobile`: React Native / Expo (Cross-platform iOS & Android) - Xem chi tiết tại [apps/mobile/AGENTS.md](file:///home/bao/Documents/Dwell/apps/mobile/AGENTS.md)
  - `packages/types`: Shared Types, Enums, Models & API DTOs (`@dwell/types`)
- **Database:** PostgreSQL 16+ tích hợp PostGIS extension.
- **Cache & Task Queue:** Redis 7+ + BullMQ (xử lý nhắc hạn hóa đơn, gửi OTP qua SMS/ZNS, xử lý ảnh nền).
- **Media Storage:** Cloudflare R2 / S3 (tối ưu chi phí băng thông hình ảnh).

---

## 4. QUY ƯỚC ĐẶT TÊN & CODE STYLE
- **Ngôn ngữ chung:** TypeScript trên toàn bộ codebase (Strict Mode enabled).
- **Database Tables/Columns:** `snake_case` (vd: `user_id`, `created_at`, `room_number`).
- **Code Identifiers (TypeScript):**
  - Classes, Interfaces, Types, Enums: `PascalCase` (vd: `RentalContract`, `RoomStatus`).
  - Variables, Functions, Methods: `camelCase` (vd: `calculateMonthlyBill`, `findRoomsByRadius`).
  - Constants: `UPPER_SNAKE_CASE` (vd: `DEFAULT_SEARCH_RADIUS_KM`).
- **Git Commit Convention:** Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `chore:`).
