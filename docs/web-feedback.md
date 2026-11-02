# Lỗi, trạng thái trống và thông báo Web

Các component dùng chung nằm trong `apps/web/src/components/ui`, không import
feature hoặc lấy dữ liệu nghiệp vụ. Feature quyết định nội dung và kết quả thao tác.

| Thành phần                   | Dùng khi                                                          |
| ---------------------------- | ----------------------------------------------------------------- |
| `Alert`                      | Thông báo trong trang/form: `info`, `success`, `warning`, `error` |
| `FieldError`                 | Lỗi dưới trường nhập, liên kết bằng `aria-describedby`            |
| `EmptyState`                 | Chưa có dữ liệu/kết quả, có mô tả và hành động tiếp theo          |
| `PageState`                  | Khung lỗi hoặc không tìm thấy với tiêu đề, mô tả và hành động     |
| `ToastProvider` / `useToast` | Phản hồi ngắn sau thao tác ngoài modal                            |
| `getErrorMessage`            | Chuyển mã lỗi đã biết thành thông báo tiếng Việt an toàn          |

## Thông báo trong form

```tsx
import { Alert } from '@/components/ui/Alert';
import { FieldError } from '@/components/ui/FieldError';

<input
  id="name"
  aria-invalid={Boolean(error)}
  aria-describedby={error ? 'name-error' : undefined}
/>
<FieldError id="name-error" message={error} />
{message && <Alert tone="success">{message}</Alert>}
```

`FieldError` không render khi chưa có lỗi. Chỉ báo thành công sau khi thao tác thực
sự hoàn tất. Các luồng demo tiếp tục nói rõ phạm vi lưu trên trình duyệt hoặc chưa
gửi đến hệ thống; không báo đã đổi mật khẩu/gửi báo cáo thật.

## Toast

Root layout đặt `ToastProvider` bên ngoài các provider tính năng, giữ thông báo qua
điều hướng client. Gọi trong event handler, không gọi lúc render:

```tsx
"use client";

import { useToast } from "@/components/providers/ToastProvider";

// Trong component:
const { notify, dismiss } = useToast();
notify({ id: "save-profile", tone: "success", message: "Đã lưu thay đổi." });
notify({
  id: "save-profile",
  tone: "error",
  message: "Chưa thể lưu. Vui lòng thử lại.",
});
dismiss("save-profile");
```

- Cùng `id` thay thế thông báo cũ và bắt đầu lại thời gian hiển thị.
- `success`/`info` mặc định tự đóng sau 5 giây; `warning`/`error` chờ đóng thủ công.
  Có thể truyền `duration` theo mili giây, `0` để giữ lại.
- Tạm dừng đếm khi rê chuột, focus trong thông báo hoặc chuyển tab trình duyệt.
- Tối đa ba toast; thêm toast thứ tư sẽ bỏ toast cũ nhất.
- Có nút đóng dùng bàn phím và vùng đọc thông báo cho trình đọc màn hình.
- Form trong `<dialog>` dùng `Alert`/`FieldError` ngay trong modal: toast ngoài modal
  có thể bị lớp top layer che hoặc không truy cập được khi modal mở.

## Trang lỗi và 404

- `app/not-found.tsx`: đường dẫn không tồn tại.
- `app/rooms/[id]/not-found.tsx`: tin đăng không tồn tại, dùng chung `PageState`.
- `app/error.tsx`: sự cố trong cây route, dùng `retry()` của Next.js đang cài.
- `app/global-error.tsx`: sự cố ảnh hưởng root layout, tự dựng `html`, `body`, CSS
  và tiêu đề; không phụ thuộc session hay provider tính năng.

Thông báo lỗi bất ngờ không hiển thị nguyên `error.message`, stack hoặc dữ liệu
request. `getErrorMessage(error)` chỉ dùng thông báo trong danh sách mã lỗi biết
trước, HTTP status phù hợp hoặc fallback an toàn. Khi nối API, bổ sung mapping tại
`src/lib/errors.ts`; field validation vẫn phải gắn vào đúng trường nhập.

Error boundary xử lý lỗi khi render. Lỗi thao tác bất đồng bộ trong event handler
cần được `try/catch` rồi hiển thị bằng `Alert` hoặc toast. Không dùng error boundary
thay cho validation hoặc kiểm tra quyền của Backend.
