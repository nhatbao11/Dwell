# 📜 AGENTS.md - Quy Tắc Phát Triển Mobile App (`apps/mobile`)

Tài liệu này là **kim chỉ nam bắt buộc (Invariable Rules)** dành riêng cho AI Agents và kỹ sư phát triển ứng dụng di động tại thư mục `apps/mobile`.

---

## 1. NGUYÊN TẮC THIẾT KẾ BẤT BIẾN (INVARIABLE MOBILE RULES)

### Quy tắc 1: Mobile-First UX & Hiệu Năng 60 FPS
- Mọi màn hình phải có trạng thái phản hồi tức thì (Optimistic updates khi tương tác).
- Sử dụng **Skeleton Loader** khi chờ dữ liệu mạng; tuyệt đối không để màn hình trắng hoặc treo UI thread.
- Danh sách dài (danh sách phòng trọ, hóa đơn) bắt buộc dùng `FlashList` hoặc `FlatList` có memoization (`keyExtractor`, `getItemLayout`, `React.memo`), tuyệt đối không render danh sách dài bằng `ScrollView` kết hợp `map()`.

### Quy tắc 2: Quản lý Phiên Đăng Nhập & Tự Động Refresh Token
- Access Token (ngắn hạn: 15 phút) và Refresh Token (dài hạn: 7 ngày) phải được lưu trữ trong `expo-secure-store`.
- Axios Client phải cài đặt Interceptor:
  - Khi nhận response HTTP `401 Unauthorized` với mã `TOKEN_EXPIRED`: Tạm giữ request hiện tại -> Gọi API `/api/v1/auth/refresh-token` -> Cập nhật token mới vào SecureStore -> Thực thi lại request ban đầu một cách trong suốt với người dùng.
  - Nếu refresh token thất bại hoặc hết hạn: Xóa thông tin xác thực và điều hướng người dùng về màn hình `(auth)/login` kèm thông báo lý do.

### Quy tắc 3: Xử lý Tọa Độ & Quyền Truy Cập (Permissions)
- Luôn kiểm tra trạng thái quyền (Location, Camera, Push Notifications) trước khi gọi API phần cứng.
- Nếu người dùng từ chối cấp quyền, hiển thị hộp thoại giải thích rõ lý do tiện ích (vd: *"Cần quyền định vị để tìm phòng trọ gần bạn nhất"*) kèm nút điều hướng đến Cài đặt hệ thống (App Settings). Không crash ứng dụng khi không có quyền.
- Tọa độ gửi lên backend phải luôn tuân thủ cặp số thực: `latitude`, `longitude`.

### Quy tắc 4: Tối Ưu Hóa Dữ Liệu & Hình Ảnh Di Động
- Trước khi upload ảnh phòng trọ hoặc ảnh công tơ điện nước lên server:
  - Bắt buộc xử lý nén và resize ảnh thông qua `expo-image-manipulator` (chiều rộng tối đa 1920px, chất lượng nén JPEG ~80%).
  - Tuyệt đối không upload ảnh thô dung lượng lớn (> 5MB) trực tiếp từ camera của điện thoại.

### Quy tắc 5: Tương Thích Giao Diện & Safe Area
- Mọi màn hình phải tôn trọng vùng an toàn màn hình (`SafeAreaView` từ `react-native-safe-area-context`) để tránh bị che bởi tai thỏ (Notch), Dynamic Island, hoặc thanh điều hướng cử chỉ Android.
- Hỗ trợ tốt cả hai nền tảng iOS và Android (Icon, font chữ, hành vi nút Back vật lý của Android).

---

## 2. QUY ƯỚC ĐẶT TÊN & CODE STYLE (MOBILE SPECIFIC)

- **Ngôn ngữ:** TypeScript (Strict Mode).
- **Navigation (Expo Router):**
  - Màn hình: `kebab-case.tsx` hoặc `[param].tsx` (vd: `meter-reading.tsx`, `[id].tsx`).
  - Layout: `_layout.tsx`.
- **Thành phần giao diện (Components):** `PascalCase.tsx` (vd: `RoomCard.tsx`, `BadgeStatus.tsx`, `VietQrModal.tsx`).
- **Hook & Helpers:** `camelCase.ts` bắt đầu bằng `use` cho hook (vd: `useCurrentLocation.ts`, `useAuth.ts`, `formatCurrency.ts`).
- **Types:** Luôn ưu tiên tái sử dụng các model và enum từ package `@dwell/types` thay vì định nghĩa lại thủ công.

---

## 3. CHECKLIST KIỂM THỬ TRƯỚC KHI COMMIT MÀN HÌNH MỚI

Khi tạo một màn hình mới trong `apps/mobile/app/`:
- [ ] Màn hình bọc trong `SafeAreaView` chuẩn mực.
- [ ] Đã xử lý đủ 4 trạng thái: Loading (Skeleton), Error (Retry button), Empty data, và Success data.
- [ ] Bàn phím không che mất các trường nhập liệu (`KeyboardAvoidingView` hoặc `react-native-keyboard-controller`).
- [ ] Đã test nút Back trên Android hoạt động đúng kỳ vọng.
- [ ] Không có cảnh báo vàng (YellowBox warning) hoặc lỗi type TypeScript khi build.
