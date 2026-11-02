# 🏠 Dwell - Hệ Sinh Thái Thuê Trọ & Giải Pháp Lưu Trú - Nhân Lực KCN

> **Dwell** là nền tảng số kết nối giữa **Chủ trọ** và **Người đi thuê** (sinh viên, người đi làm), hướng tới mở rộng mô hình **Combo Chỗ ở + Việc làm / Nguồn nhân lực cho các Khu Công Nghiệp (KCN)**.

---

## 🗺️ Lộ Trình Phát Triển (Implementation Roadmap)

### 📌 Giai đoạn 1: Core Marketplace & Rental Management (MVP B2C)
- [x] Khởi tạo kiến trúc Monorepo & Quy chuẩn kỹ thuật bất biến ([AGENTS.md](file:///home/bao/Documents/Dwell/AGENTS.md)).
- [x] Tạo Skill kiến trúc & Domain Data Model ([dwell-architecture](file:///home/bao/Documents/Dwell/.agents/skills/dwell-architecture/SKILL.md)).
- [x] Tạo gói thư viện dùng chung `@dwell/types` cho toàn bộ các ứng dụng.
- [ ] Xây dựng **Backend API (`apps/api`)**:
  - Module Xác thực đa nền tảng (JWT Auth, OTP qua SĐT, Phân quyền RBAC).
  - Module Khu trọ & Phòng trọ (`Property & Room Management`).
  - Module Bản đồ & Tìm kiếm địa lý PostGIS (`Geospatial Search by Radius & KCN`).
  - Module Đặt lịch xem phòng & Đặt cọc giữ chỗ.
  - Module Quản lý Hợp đồng điện tử & Hóa đơn điện nước định kỳ.
- [ ] Xây dựng **Web Portal (`apps/web` - Next.js)**:
  - Landing page & Trang chủ tìm kiếm tối ưu SEO.
  - Trang kết quả tìm kiếm tích hợp bản đồ tương tác (Leaflet/Mapbox).
  - Chi tiết phòng trọ, hình ảnh 360/ảnh thực tế, bảng chi phí minh bạch.
  - Cổng Dashboard cho Chủ trọ quản lý dãy phòng và tạo hóa đơn.

### 📌 Giai đoạn 2: Mobile App Ecosystem (iOS & Android)
- [ ] Khởi tạo **Mobile App (`apps/mobile` - React Native/Expo)**:
  - Ứng dụng dành cho **Khách thuê**: Tìm kiếm nhanh, định vị phòng quanh mình, chat trực tiếp với chủ trọ, thanh toán tiền phòng qua VietQR, nhận thông báo đẩy hóa đơn.
  - Ứng dụng dành cho **Chủ trọ**: Chụp ảnh đăng phòng nhanh, ghi số điện nước bằng camera, quản lý danh sách người thuê và hợp đồng tức thì.

### 📌 Giai đoạn 3: B2B Expansion - Khu Công Nghiệp & Nguồn Nhân Lực
- [ ] Phân hệ Doanh nghiệp / Ban Quản Lý KCN (`apps/b2b` hoặc Portal riêng):
  - Tính năng đặt phòng theo lô (`Bulk / Corporate Housing`) cho đợt tuyển dụng công nhân.
  - Cổng kết nối tin tuyển dụng việc làm KCN đính kèm cam kết chỗ ở (`Job & Housing Package`).
  - Hỗ trợ công nhân ngoại tỉnh tìm việc + nhận phòng ngay khi tới KCN.

---

## 📂 Cấu Trúc Monorepo

```text
Dwell/
├── AGENTS.md                  # Quy tắc bất biến & kim chỉ nam dự án
├── .agents/
│   └── skills/
│       └── dwell-architecture/ # Skill hướng dẫn dữ liệu, API & nghiệp vụ
├── packages/
│   └── types/                 # Kiểu dữ liệu, Enums & Interfaces dùng chung
├── apps/
│   ├── api/                   # Backend REST API (NestJS + PostgreSQL + PostGIS)
│   ├── web/                   # Web Portal tìm kiếm & SEO (Next.js)
│   └── mobile/                # Mobile App iOS & Android (React Native / Expo)
├── package.json               # Root monorepo workspace config
└── README.md
```
