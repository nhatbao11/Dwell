# 📱 Dwell Mobile App (`apps/mobile`)

> Hiện thư mục này chỉ có tài liệu định hướng, chưa có mã ứng dụng hoặc `package.json`.
> Cấu trúc và thư viện bên dưới là thiết kế dự kiến.

## Trạng thái mất kết nối dùng chung

Khi triển khai ứng dụng iOS/Android, gắn màn hình mất mạng tại root layout cho mọi
luồng và vai trò, kể cả trước khi đăng nhập. Đồng bộ hành vi với Web:

- Hiện “Không có kết nối mạng”, hướng dẫn kiểm tra Wi-Fi/dữ liệu di động và nút “Thử lại”.
- Tự ẩn khi kết nối trở lại; giữ nguyên màn hình, dữ liệu đang nhập và phiên đăng nhập.
- Giữ cây điều hướng được mount; không thay toàn bộ ứng dụng bằng màn hình mất mạng.
- Tôn trọng safe area; nút Back Android không đóng cảnh báo khi vẫn mất mạng.
- Phân biệt mất kết nối với lỗi API, hết phiên hoặc bị từ chối quyền truy cập.

Web đã tích hợp tại `apps/web/src/app/layout.tsx`; ứng dụng native chưa được triển khai.

Ứng dụng di động đa nền tảng (**iOS & Android**) của hệ sinh thái **Dwell**, phục vụ hai đối tượng người dùng chính: **Người thuê trọ (Tenant)** và **Chủ trọ (Landlord)** với trải nghiệm mượt mà, phản hồi tức thì và tương tác vị trí thông minh.

---

## 🛠️ Công Nghệ & Thư Viện Lõi (Technology Stack)

| Thành phần | Thư viện / Công nghệ | Mô tả & Mục đích |
|---|---|---|
| **Core Framework** | [React Native](https://reactnative.dev/) + [Expo](https://expo.dev/) (SDK 52+) | Khung phát triển ứng dụng di động cross-platform hiệu năng cao |
| **Language** | TypeScript (Strict Mode) | Type-safe, đồng bộ types từ gói `@dwell/types` |
| **Routing & Navigation** | [Expo Router](https://docs.expo.dev/router/introduction/) | File-based routing chuẩn hóa (Tabs, Stacks, Modals, Deep Linking) |
| **Client State** | [Zustand](https://github.com/pmndrs/zustand) | Quản lý state gọn nhẹ (Auth session, Bộ lọc tìm kiếm, Theme) |
| **Server State & Cache** | [TanStack Query v5](https://tanstack.com/query/latest) (React Query) | Quản lý data fetching, caching thông minh, phân trang cursor-based |
| **Styling** | NativeWind / React Native StyleSheet | Giao diện hiện đại, tối ưu rendering, hỗ trợ chế độ Tối/Sáng linh hoạt |
| **Bản đồ & GPS** | Expo Location + React Native Maps | Định vị tìm phòng trọ quanh vị trí hiện tại, chỉ đường tới KCN |
| **Lưu trữ an toàn** | `expo-secure-store` & MMKV | Lưu trữ mã JWT Access/Refresh Token và cache dữ liệu siêu tốc |
| **Camera & Hình ảnh** | `expo-camera` + `expo-image-manipulator` | Chụp ảnh công tơ điện nước, nén ảnh chất lượng cao trước khi upload |
| **Thông báo đẩy** | `expo-notifications` | Nhận thông báo nhắc lịch hẹn xem phòng, hóa đơn hàng tháng và tin tức |
| **Thanh toán nhanh** | VietQR Deep Linking | Sinh mã QR và mở ứng dụng ngân hàng tự động điền tiền phòng |

---

## 📁 Cấu Trúc Thư Mục Tiêu Chuẩn (Project Structure)

```text
apps/mobile/
├── app/                              # Expo Router Pages & Navigation Flows
│   ├── (auth)/                       # Luồng xác thực tài khoản
│   │   ├── login.tsx                 # Đăng nhập qua Số điện thoại / Mật khẩu
│   │   ├── verify-otp.tsx            # Xác minh mã OTP SMS / ZNS
│   │   └── register.tsx              # Đăng ký thông tin tài khoản & vai trò
│   ├── (tabs)/                       # 4 Tabs chính dành cho Người thuê
│   │   ├── index.tsx                 # Tab Khám phá: Bản đồ & Danh sách phòng quanh đây
│   │   ├── appointments.tsx          # Tab Lịch hẹn xem phòng & Trạng thái
│   │   ├── contracts.tsx             # Tab Phòng đang ở, Hợp đồng & Hóa đơn
│   │   └── profile.tsx               # Tab Tài khoản, Cài đặt & Đổi sang vai trò Chủ trọ
│   ├── (landlord)/                   # Phân hệ nghiệp vụ dành cho Chủ trọ
│   │   ├── properties/               # Quản lý danh sách khu nhà trọ & phòng
│   │   ├── meter-reading.tsx         # Camera chụp & chốt chỉ số điện nước tháng
│   │   └── create-invoice.tsx        # Tạo hóa đơn hàng tháng & gửi thông báo
│   ├── room/
│   │   └── [id].tsx                  # Màn hình chi tiết phòng trọ, tiện ích, ảnh 360
│   ├── _layout.tsx                   # Root layout, Theme provider, Auth provider
│   └── +not-found.tsx                # Màn hình 404
├── src/
│   ├── components/                   # UI components tái sử dụng (Button, Input, Card, Modal)
│   ├── hooks/                        # Custom hooks (useAuth, useLocation, useRoomsQuery)
│   ├── services/                     # Cấu hình Axios Client (Interceptors tự động refresh token)
│   ├── stores/                       # Zustand store (authStore, filterStore)
│   └── utils/                        # Các hàm tiện ích (format tiền tệ VND, tính khoảng cách km)
├── assets/                           # Icons, Splash screen, hình ảnh minh họa
├── AGENTS.md                         # Quy chuẩn lập trình & hướng dẫn cho AI Agents
├── package.json                      # Cấu hình dependencies & scripts của ứng dụng Mobile
└── README.md                         # Tài liệu giới thiệu & hướng dẫn chạy ứng dụng
```

---

## 📱 Luồng Nghiệp Vụ Chính Trên Ứng Dụng

### 1. Trải nghiệm Khách thuê (Tenant)
1. **Tìm kiếm vị trí tức thì:** Ứng dụng tự động lấy tọa độ GPS của người dùng -> Gọi API Backend PostGIS để tìm danh sách phòng trọ trống trong bán kính 1 - 5 km.
2. **Đặt lịch xem phòng:** Chọn khung giờ rảnh và gửi yêu cầu xem phòng -> Nhận push notification khi chủ trọ xác nhận.
3. **Thanh toán tiền phòng 1 chạm:** Hàng tháng nhận thông báo hóa đơn -> Bấm "Thanh toán VietQR" để mở app ngân hàng với nội dung & số tiền được điền sẵn.

### 2. Tiện ích Chủ trọ (Landlord)
1. **Chụp ảnh chốt điện nước:** Dùng camera chụp mặt công tơ -> Nhập số mới -> Ứng dụng tự tính tiền dựa trên đơn giá hợp đồng và gửi hóa đơn tức thì cho người thuê.
2. **Quản lý phòng trống:** Xem trực quan sơ đồ phòng (Trống, Đã đặt cọc, Đang ở, Bảo trì).

---

## 🚀 Hướng Dẫn Phát Triển (Development Setup)

```bash
# 1. Chạy từ thư mục gốc Monorepo
npm run dev:mobile

# Hoặc vào trực tiếp thư mục apps/mobile
cd apps/mobile
npx expo start

# 2. Quét mã QR bằng ứng dụng Expo Go trên điện thoại (iOS / Android)
# Hoặc nhấn 'a' để mở Android Emulator, nhấn 'i' để mở iOS Simulator
```
