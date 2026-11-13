# 🏠 Dwell - Hệ Sinh Thái Thuê Trọ & Giải Pháp Lưu Trú - Nhân Lực KCN

> **Dwell** là nền tảng công nghệ kết nối minh bạch giữa **Chủ trọ (Landlord)** và **Người đi thuê (Tenant)** (sinh viên, người đi làm), hướng tới mở rộng mô hình **Combo Chỗ ở + Việc làm / Nguồn nhân lực cho các Khu Công Nghiệp (KCN)**.

---

## CI/CD và triển khai Web

GitHub Actions kiểm tra format, lint, TypeScript và production build cho PR vào
`staging`/`production` và push lên hai nhánh này. CD có thể bật để triển khai Preview và Production lên
Vercel sau khi CI đạt. Xem [hướng dẫn thiết lập CI/CD](docs/deployment-vercel.md).

Redis và worker email/media có cấu hình riêng cho máy AWS Lightsail 2 GB; Web/API
vẫn trên Vercel. Xem [hướng dẫn AWS workers](docs/deployment-aws-workers.md) để thiết
lập TLS, giới hạn tài nguyên, credit/budget và tự động deploy Docker image.

---

## 🗺️ Lộ Trình Phát Triển (Implementation Roadmap)

### 📌 Giai đoạn 1: Core Marketplace & Rental Management (MVP B2C)

- [x] Khởi tạo kiến trúc Monorepo & Quy chuẩn kỹ thuật bất biến ([`AGENTS.md`](file:///home/bao/Documents/Dwell/AGENTS.md)).
- [x] Tạo Skill kiến trúc & Domain Data Model ([`dwell-architecture`](file:///home/bao/Documents/Dwell/.agents/skills/dwell-architecture/SKILL.md)).
- [x] Tạo gói thư viện dùng chung [`@dwell/types`](file:///home/bao/Documents/Dwell/packages/types/README.md) cho toàn bộ các ứng dụng.
- [ ] Xây dựng **Backend API ([`apps/api`](file:///home/bao/Documents/Dwell/apps/api/README.md))**:
  - Module Xác thực đa nền tảng (JWT Auth, Khôi phục mật khẩu qua Email Queue, Phân quyền RBAC; không dùng SIM SMS/OTP).
  - Module Khu trọ & Phòng trọ (`Property & Room Management`).
  - Module Bản đồ & Tìm kiếm địa lý PostGIS (`Geospatial Search by Radius & KCN`).
  - [x] Module lưu tin và tìm kiếm theo tài khoản người thuê ([tài liệu](docs/backend/11-tenant-saved.md)).
  - Module Đặt lịch xem phòng & Đặt cọc giữ chỗ.
  - Module Quản lý Hợp đồng điện tử & Hóa đơn điện nước định kỳ.
- [ ] Xây dựng **Web Portal ([`apps/web`](file:///home/bao/Documents/Dwell/apps/web/README.md) - Next.js)**:
  - Landing page & Trang chủ tìm kiếm tối ưu SEO.
  - Trang kết quả tìm kiếm tích hợp bản đồ tương tác (Leaflet/Mapbox).
  - Chi tiết phòng trọ, hình ảnh thực tế, bảng chi phí minh bạch.
  - Cổng Dashboard cho Chủ trọ quản lý dãy phòng và tạo hóa đơn.

### 📌 Giai đoạn 2: Mobile App Ecosystem (iOS & Android)

- [ ] Khởi tạo **Mobile App ([`apps/mobile`](file:///home/bao/Documents/Dwell/apps/mobile/README.md) - React Native/Expo)**:
  - Ứng dụng dành cho **Khách thuê**: Tìm kiếm nhanh, định vị phòng quanh mình, chat trực tiếp với chủ trọ, thanh toán tiền phòng qua VietQR, nhận thông báo đẩy hóa đơn.
  - Ứng dụng dành cho **Chủ trọ**: Chụp ảnh đăng phòng nhanh, ghi số điện nước bằng camera, quản lý danh sách người thuê và hợp đồng tức thì.

### 📌 Giai đoạn 3: B2B Expansion - Khu Công Nghiệp & Nguồn Nhân Lực

- [ ] Phân hệ Doanh nghiệp / Ban Quản Lý KCN:
  - Tính năng đặt phòng theo lô (`Bulk / Corporate Housing`) cho đợt tuyển dụng công nhân.
  - Cổng kết nối tin tuyển dụng việc làm KCN đính kèm cam kết chỗ ở (`Job & Housing Package`).
  - Hỗ trợ công nhân ngoại tỉnh tìm việc + nhận phòng ngay khi tới KCN.

---

## 🛠️ Ngăn Xếp Công Nghệ Chuẩn Hóa (Standard Tech Stack)

| Phân hệ          | Công nghệ chủ chốt                                                          | Tài liệu quy tắc                                                                        |
| ---------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| **Backend API**  | NestJS, PostgreSQL 16+ (PostGIS), Prisma ORM, Redis, BullMQ, Socket.io, JWT | [`apps/api/AGENTS.md`](file:///home/bao/Documents/Dwell/apps/api/AGENTS.md)             |
| **Web Portal**   | Next.js (App Router), React 19, TailwindCSS v4, Leaflet / Mapbox            | [`apps/web/AGENTS.md`](file:///home/bao/Documents/Dwell/apps/web/AGENTS.md)             |
| **Mobile App**   | React Native, Expo (SDK 52+), Expo Router, Zustand, TanStack Query          | [`apps/mobile/AGENTS.md`](file:///home/bao/Documents/Dwell/apps/mobile/AGENTS.md)       |
| **Shared Types** | TypeScript Strict Mode, Zod schemas, Shared Enums & DTOs                    | [`packages/types/README.md`](file:///home/bao/Documents/Dwell/packages/types/README.md) |

---

## 📂 Cấu Trúc Monorepo

```text
Dwell/
├── AGENTS.md                  # Quy tắc cốt lõi bất biến toàn dự án
├── .agents/
│   └── skills/
│       └── dwell-architecture/# Skill hướng dẫn dữ liệu, API & nghiệp vụ
├── packages/
│   └── types/                 # Kiểu dữ liệu, Enums & Interfaces dùng chung (@dwell/types)
├── apps/
│   ├── api/                   # Backend REST API (NestJS + PostgreSQL + PostGIS)
│   ├── web/                   # Web Portal tìm kiếm & SEO (Next.js)
│   └── mobile/                # Mobile App iOS & Android (React Native / Expo)
├── package.json               # Cấu hình npm workspaces
└── README.md                  # Tổng quan dự án Dwell
```

---

## ⚡ Các Lệnh Điều Hành Chính (Monorepo Scripts)

```bash
# Cài đặt toàn bộ dependencies cho các workspaces
npm install

# Khởi chạy môi trường phát triển từng ứng dụng
npm run dev:api      # Chạy Backend API (NestJS dev mode)
npm run dev:web      # Chạy Web Portal (Next.js dev mode tại http://localhost:3000)
npm run dev:mobile   # Chạy Mobile App (Expo Metro bundler)

# Build tất cả các packages và apps
npm run build:all

# Chạy linting toàn dự án
npm run lint:all
```
