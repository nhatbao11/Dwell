<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# 📜 AGENTS.md - Quy Tắc Phát Triển Web Portal (`apps/web`)

Tài liệu này là **kim chỉ nam bắt buộc (Invariable Rules)** dành riêng cho AI Agents và kỹ sư phát triển Web Portal tại thư mục `apps/web`.

---

## 1. NGUYÊN TẮC THIẾT KẾ BẤT BIẾN (INVARIABLE WEB RULES)

### Quy tắc 1: Headless Architecture - Không Trực Tiếp Truy Cập Database
- Next.js đóng vai trò Client/Presentation Layer. Tuyệt đối **không** import Prisma trực tiếp trong `apps/web` hay viết code kết nối PostgreSQL tại đây.
- Mọi dữ liệu phải được fetch thông qua RESTful API của backend `apps/api` (`http://localhost:4000/api/v1/...`).
- Không tạo Server Actions phụ thuộc chặt chẽ vào backend; dữ liệu submit form phải gửi tới API endpoints chuẩn để Mobile App cũng có thể sử dụng lại cùng 1 backend logic.

### Quy tắc 2: Tối Ưu SEO & Rendering Strategy Chuẩn Mực
- **Trang Marketing & Chi tiết phòng trọ (`/`, `/search`, `/rooms/[id]`, `/khu-cong-nghiep/[slug]`):**
  - Bắt buộc là **Server Components (RSC)** để HTML được render sẵn phía server.
  - Phải có hàm `generateMetadata()` sinh đầy đủ `title`, `description`, `openGraph`, và thẻ schema JSON-LD.
- **Trang Tương tác & Dashboard (`'use client'`):**
  - Chỉ đánh dấu `'use client'` ở cấp độ Component cần tương tác (vd: Form, Modal, MapView, Dropdown).
  - Không bao giờ đặt `'use client'` ở file `page.tsx` hoặc `layout.tsx` gốc nếu không thực sự bắt buộc.

### Quy tắc 3: Thiết Kế Giao Diện Đẳng Cấp (Premium Design System)
- Tuân thủ nghiêm ngặt bảng màu và typography hiện đại:
  - Font chữ chuẩn: Inter / Outfit / Plus Jakarta Sans.
  - Màu sắc hài hòa, độ tương phản chuẩn WCAG 2.1 AA.
  - Micro-interactions: Hover state mượt mà, chuyển cảnh êm ái, skeleton loaders khi tải dữ liệu.
  - Tuyệt đối không để vỡ layout trên các kích thước màn hình: Mobile (375px), Tablet (768px), Laptop (1024px), Desktop (1440px+).

### Quy tắc 4: Tích Hợp Bản Đồ Chuẩn Bán Kính
- Bản đồ tương tác (Leaflet/Mapbox) phải lazy load bằng `next/dynamic` với tùy chọn `{ ssr: false }` để tránh lỗi `window is not defined` trên server.
- Bản đồ phải hỗ trợ vẽ bán kính tìm kiếm (vd: vòng tròn bán kính 2km quanh KCN được chọn).

### Quy tắc 5: Tái Sử Dụng Kiểu Dữ Liệu Từ `@dwell/types`
- Mọi Interfaces và Types (như `Room`, `Property`, `RentalContract`, `MonthlyInvoice`, `ApiResponse`) phải được import từ `@dwell/types`.
- Tuyệt đối không tự định nghĩa lại các kiểu dữ liệu đã có sẵn trong gói shared.

---

## 2. QUY ƯỚC ĐẶT TÊN & CODE STYLE (WEB SPECIFIC)

- **Ngôn ngữ:** TypeScript (Strict Mode).
- **Thư mục routes (App Router):** `kebab-case` (vd: `room-details`, `meter-reading`).
- **Components:** `PascalCase.tsx` (vd: `RoomCard.tsx`, `FilterSidebar.tsx`, `Navbar.tsx`).
- **CSS Utility:** Sử dụng TailwindCSS v4. Tránh viết inline styles trừ trường hợp giá trị động bất khả kháng (như tọa độ map hoặc slider width).

---

## 3. CHECKLIST KIỂM THỬ TRƯỚC KHI COMMIT TÍNH NĂNG MỚI

Khi tạo hoặc sửa một trang/component trong `apps/web`:
- [ ] Trang công khai có đầy đủ thẻ `title` và `meta description` phục vụ SEO.
- [ ] Không có lỗi hydration (`Text content did not match server-rendered HTML`).
- [ ] Component bản đồ được lazy load an toàn với `{ ssr: false }`.
- [ ] Layout hiển thị hoàn hảo trên cả di động (Mobile Responsive test).
- [ ] Không có biến `any` hoặc cảnh báo TypeScript khi chạy `npm run lint`.

## 4. TỔ CHỨC MÃ NGUỒN THEO TÍNH NĂNG

- `src/app` dành cho route, metadata, loading và not-found; phần ghép giao diện lớn nằm trong view của feature.
- `src/features/home` sở hữu nội dung trang chủ. `src/features/rentals` sở hữu tìm kiếm, danh sách, chi tiết và lưu tin thuê phòng. `rentals` không import ngược `home`.
- `src/components/layout` và `src/components/ui` là mã dùng chung, không import feature. `src/lib` và `src/config` cũng không phụ thuộc feature.
- Đọc dữ liệu thuê phòng qua `src/features/rentals/data/rentals.server.ts`; không import `mocks` vào component, page hoặc tiện ích chung. Dữ liệu mẫu và các truy vấn mô phỏng nằm trong `features/rentals/mocks`, chỉ được dùng qua đầu mối dữ liệu server.
- Kiểu nghiệp vụ dùng chung tiếp tục import từ `@dwell/types`. Kiểu props, query URL và view model riêng của Web nằm trong feature tương ứng.
- Khi nối Backend, thay nguồn dữ liệu bằng REST API; không chuyển nghiệp vụ tìm kiếm, đặt cọc, hợp đồng hoặc hóa đơn vào Web.
- Định dạng mã bằng `npm run format --workspace=@dwell/web`; kiểm tra bằng `npm run format:check --workspace=@dwell/web`. ESLint kiểm tra ranh giới phụ thuộc.
