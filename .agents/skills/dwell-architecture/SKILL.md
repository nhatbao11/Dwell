---
name: dwell-architecture
description: >-
  Cung cấp kiến thức nghiệp vụ, mô hình dữ liệu (Data Models), luồng nghiệp vụ (Workflows),
  và quy chuẩn thiết kế API cho dự án Dwell (Nền tảng thuê trọ & Chỗ ở KCN). Kích hoạt skill này
  khi lập trình, thiết kế cơ sở dữ liệu, hoặc triển khai tính năng cho Backend, Web, hoặc Mobile App của Dwell.
---

# Dwell Architecture & Domain Blueprint

Skill này hướng dẫn chi tiết về các thực thể nghiệp vụ và luồng dữ liệu chuẩn của hệ thống Dwell.

---

## 1. Domain Entities & Database Schema Blueprint

### 1.1 Quản lý Người dùng & Doanh nghiệp
* **`User`**:
  * `id` (UUID), `phone` (duy nhất, dùng để đăng nhập chính qua OTP), `email`, `password_hash`, `full_name`, `avatar_url`, `identity_card_number` (CCCD xác thực), `role` (`TENANT`, `LANDLORD`, `ENTERPRISE_HR`, `ADMIN`), `is_verified` (Boolean).
* **`EnterpriseProfile`** (Dành cho Doanh nghiệp / KCN ở Giai đoạn 2):
  * `id`, `user_id`, `company_name`, `tax_code`, `industrial_zone_id`, `address`, `contact_person`, `phone`.

### 1.2 Quản lý Bất động sản & Phòng trọ (Core)
* **`Property`** (Khu nhà trọ / Tòa nhà căn hộ):
  * `id`, `landlord_id`, `title`, `address_line`, `ward`, `district`, `province`, `latitude`, `longitude` (PostGIS `geometry(Point, 4326)`), `description`, `amenities` (JSON/Array: wifi, parking, camera, elevator...), `rules` (JSON: giờ giấc, thú cưng...), `cover_image`.
* **`Room`** (Phòng trọ cụ thể trong khu trọ):
  * `id`, `property_id`, `room_number` (vd: "Phòng 204"), `floor`, `area_sqm` (diện tích m²), `base_price_monthly` (giá thuê/tháng), `deposit_amount` (tiền cọc), `max_tenants` (số người ở tối đa), `electricity_rate` (giá điện/kWh), `water_rate` (giá nước), `status` (`AVAILABLE`, `RESERVED`, `OCCUPIED`, `MAINTENANCE`), `images` (Array URLs).

### 1.3 Giao dịch, Đặt hẹn, Hợp đồng & Hóa đơn
* **`RoomViewingAppointment`** (Hẹn lịch xem phòng):
  * `id`, `tenant_id`, `room_id`, `scheduled_at`, `note`, `status` (`PENDING`, `CONFIRMED`, `CANCELLED`, `COMPLETED`).
* **`RentalContract`** (Hợp đồng thuê phòng):
  * `id`, `room_id`, `landlord_id`, `tenant_id`, `start_date`, `end_date`, `monthly_rent`, `deposit_paid`, `contract_document_url`, `status` (`ACTIVE`, `EXPIRED`, `TERMINATED`).
* **`MonthlyInvoice`** (Hóa đơn tiền phòng & dịch vụ hàng tháng):
  * `id`, `contract_id`, `month`, `year`, `room_fee`, `old_electricity_num`, `new_electricity_num`, `electricity_cost`, `old_water_num`, `new_water_num`, `water_cost`, `extra_fees` (rác, wifi, xe...), `total_amount`, `status` (`UNPAID`, `PAID`, `OVERDUE`), `paid_at`.

### 1.4 Phân hệ KCN & Nguồn nhân lực (Industrial Workforce Extension)
* **`IndustrialZone`** (Khu công nghiệp):
  * `id`, `name` (vd: "KCN VSIP 1", "KCN Yên Phong"), `province`, `district`, `latitude`, `longitude`, `radius_km`.
* **`WorkforceHousingRequest`** (Doanh nghiệp đặt phòng theo lô cho công nhân):
  * `id`, `enterprise_id`, `industrial_zone_id`, `required_beds` (số lượng chỗ ở cần), `budget_per_person`, `target_move_in_date`, `status` (`DRAFT`, `SEARCHING`, `ALLOCATED`, `CLOSED`).
* **`JobHousingPackage`** (Tin tuyển dụng KCN đính kèm cam kết chỗ ở):
  * `id`, `enterprise_id`, `job_title`, `salary_range`, `benefits`, `housing_policy` ("Miễn phí 100%", "Hỗ trợ 50%", "Ký túc xá công ty"), `available_vacancies`.

---

## 2. API Response Standard (Chuẩn phản hồi API)

Mọi API của Backend Dwell đều tuân thủ cấu trúc chuẩn:

```json
{
  "success": true,
  "data": { ... },
  "message": "Thông báo ngắn gọn (nếu cần)",
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "total_pages": 8
  }
}
```

Trường hợp lỗi:
```json
{
  "success": false,
  "error": {
    "code": "ROOM_ALREADY_RESERVED",
    "message": "Phòng này vừa được đặt cọc bởi khách hàng khác."
  }
}
```

---

## 3. Luồng nghiệp vụ cốt lõi (Core Business Flows)

### Luồng 1: Tìm kiếm & Đặt phòng (Tenant -> Landlord)
1. Khách thuê nhập vị trí (hoặc chọn KCN / Bán kính km) -> Backend gọi PostGIS lọc các `Property` & `Room` còn trạng thái `AVAILABLE`.
2. Khách gửi yêu cầu hẹn xem phòng (`RoomViewingAppointment`).
3. Chủ trọ nhận Push Notification trên điện thoại -> Bấm xác nhận hoặc gợi ý đổi giờ.
4. Sau khi xem phòng ưng ý -> Khách thanh toán tiền cọc giữ chỗ -> Trạng thái phòng chuyển sang `RESERVED` trong Database Transaction.
5. Tạo hợp đồng điện tử `RentalContract`. Khi khách vào ở, trạng thái phòng đổi thành `OCCUPIED`.

### Luồng 2: Quản lý hàng tháng (Landlord Tools)
1. Ngày chốt số điện nước -> Chủ trọ mở App chụp ảnh đồng hồ, nhập chỉ số mới -> Hệ thống tự tính hóa đơn `MonthlyInvoice`.
2. Khách nhận thông báo hóa đơn qua App / Web kèm mã QR chuyển khoản (VietQR tự động điền số tiền và nội dung).
3. Chủ trọ xác nhận đã thanh toán -> Đổi trạng thái hóa đơn sang `PAID`.

### Luồng 3: Doanh nghiệp KCN & Tuyển dụng (Phase 2)
1. Doanh nghiệp KCN gửi yêu cầu: Cần 200 chỗ ở cho công nhân mới đợt tuyển dụng tháng tới.
2. Dwell matching danh sách các khu trọ/ký túc xá đối tác gần KCN (bán kính < 5km) có khả năng đáp ứng theo cụm.
3. Ký hợp đồng lưu trú B2B -> Doanh nghiệp cấp phòng cho công nhân thông qua mã QR/App Dwell.
