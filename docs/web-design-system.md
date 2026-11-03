# Bộ giao diện dùng chung

Mọi khu vực Web sử dụng cùng một hệ icon, bảng màu và thông báo. Trang Tài chính dùng chiều rộng vùng nội dung do `AdminShell` cung cấp, giống các trang quản trị còn lại; không tự đặt giới hạn chiều rộng riêng.

## Icon

Import icon và `LucideIcon` từ `@/components/ui/icons`. Đầu mối này xuất các icon Lucide dùng trong dự án. Các tên tương đương như `CheckCircle`, `CheckCircle2` được quy về `CircleCheck`; tương tự cho icon lỗi, cảnh báo và menu. Dùng nét mặc định 2, màu `currentColor`; kích thước tùy ngữ cảnh. Không dùng emoji, ký tự quay lại thay icon thao tác, font icon hoặc CDN icon. Logo và bản đồ là tài nguyên riêng.

ESLint ngăn import trực tiếp `lucide-react` ở các trang/feature. Chỉ đầu mối icon chung được import thư viện.

## Màu

Token được khai báo một lần trong `src/app/globals.css` (`@theme static`), dùng được trong Tailwind và CSS. `config/feedback.ts` ánh xạ ngữ nghĩa với icon và màu dùng chung.

| Ngữ nghĩa | Token chữ | Nền nhẹ | Viền |
|---|---|---|---|
| Thành công, đã hoàn tất | `success` | `success-soft` | `success-border` |
| Lỗi, thất bại, thao tác nguy hiểm | `error` | `error-soft` | `error-border` |
| Cảnh báo, đang chờ, cần chú ý | `warning` | `warning-soft` | `warning-border` |
| Thông tin, đang xử lý | `info` | `info-soft` | `info-border` |
| Trung tính, bản nháp, chưa có | `neutral` | `neutral-soft` | `neutral-border` |

Các màu thương hiệu/nội dung dùng `navy`, `gold`, `ink`, `muted`, `subtle`, `surface`, `canvas`, `border`, `border-strong` và `primary-hover`. Màu xám nhạt `subtle` dành cho chú thích phụ, không thay màu nội dung chính. Màu biểu đồ phân biệt chuỗi dữ liệu, không thay cho ngữ nghĩa lỗi/thành công.

Ví dụ: `text-error`, `bg-success-soft`, `border-warning-border`; CSS: `var(--color-error)`. Không tự chọn thêm sắc độ red/green/amber cho một trang.

## Thành phần

- `Alert`: thông báo trong trang, dùng màu và icon từ `FEEDBACK_APPEARANCE`.
- `ToastProvider`: thông báo tạm thời, sử dụng `Alert`.
- `FieldError`: lỗi trường nhập, dùng `text-error` và icon lỗi chung.
- `StatusBadge`: nhãn trạng thái dùng chung. Badge cũ của Admin/Workspace gọi lại thành phần này; `danger` là bí danh tương thích của `error`.

Tên trạng thái nghiệp vụ vẫn do từng feature quyết định; cùng ngữ nghĩa phải dùng cùng tone. Thông báo lỗi có `role="alert"`; các thông báo khác dùng `role="status"`, không dựa riêng vào màu để truyền đạt nội dung.
