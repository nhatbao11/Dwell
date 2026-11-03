# Cấu trúc Web Dwell

Web dùng Next.js App Router trong monorepo; nghiệp vụ thật và phân quyền thuộc REST API độc lập. Các màn hiện tại vẫn là bản mẫu, chưa xác thực hay lưu DB thật.

## Route và layout

```text
app/layout.tsx                      Font, CSS, Toast, SavedDataProvider, session UI
├── (site)/layout.tsx               Header công khai, giữ khi chuyển trong nhóm
│   ├── (home)/layout.tsx           Footer đầy đủ
│   │   └── page.tsx                /
│   └── (browse)/layout.tsx         Footer gọn
│       ├── search/                 /search
│       ├── rooms/[id]/             /rooms/:id
│       └── explore/                /explore
├── (auth)/                         /login, /register
├── account/                        /account và các chức năng người thuê
├── landlord/                       /landlord, đăng tin, quản lý
├── admin/                          /admin, quản trị
├── collaborator/                   /collaborator, CTV
├── dashboard/                      Điểm vào theo phiên mẫu
└── saved/                          /saved, dùng AccountShell
```

Route group trong ngoặc không đổi URL. `(site)` có một layout chung; `(home)` và `(browse)` chỉ chọn footer phù hợp. Root layout vẫn duy nhất, nên các route group không tạo full page reload do đổi root layout. `loading.tsx` và `not-found.tsx` trong route có layout cha; chúng không tự dựng thêm header/footer. Thanh liên hệ di động thuộc nội dung chi tiết phòng; footer chừa khoảng ở cuối để không bị thanh che.

`components/layout/SiteLayout.tsx` vẫn là component dùng chung: route layout công khai dùng phần header, `AccountShell` dùng header/footer gọn. UI xác thực, chủ nhà, Admin và CTV có shell theo nhu cầu riêng. `DashboardEntry` và guard dùng phiên trình duyệt để thử UI, không bảo vệ dữ liệu.

## Mã theo chức năng

- `features/home`: nội dung trang chủ và màn khám phá. `features/rentals`: danh sách, tìm kiếm, chi tiết, lưu tin, tìm gần công ty.
- `features/account`, `auth`, `landlord`, `admin`, `collaborator`, `feedback`: view, component, kiểu hiển thị và trạng thái theo từng chức năng.
- `features/*/data`: điểm đọc dữ liệu phía server. `features/*/mocks`: dữ liệu và truy vấn mẫu. Các component không đọc `mocks` trực tiếp; ESLint kiểm tra ranh giới.
- `components/layout`, `components/ui`, `lib`, `config` là lớp chung, không import feature. `packages/types` chứa kiểu nghiệp vụ được chia sẻ với API/Mobile.

## Phạm vi dữ liệu và state

`SavedDataProvider` được đặt ở root vì nút lưu và bộ đếm xuất hiện trên nhiều khu vực. Dữ liệu nguồn hiện nhỏ và là mẫu; khi có API cần tải theo nhu cầu, tài khoản và phân trang.

`FeedbackProvider` chỉ được khởi tạo cho trang phản hồi người thuê/chủ nhà và trang phản hồi Admin. `CollaborationProvider` chỉ ở các trang CTV và quản trị CTV. Mỗi nguồn được khởi tạo từ đầu mối server tương ứng, không đưa vào HTML của trang chủ/tìm kiếm.

Hai provider dùng `usePreviewMemory` để chia sẻ thay đổi mẫu giữa các layout trong cùng tab khi điều hướng client. Store chỉ nằm trong bộ nhớ trình duyệt, không ghi cookie/localStorage và khôi phục dữ liệu gốc sau tải lại. Hai nhóm state độc lập; subscriber được gỡ khi component unmount. Store này không phải hệ thống xác thực hoặc dữ liệu đa người dùng.

`OperationsProvider` quản lý dịch vụ và vận hành Admin. Nguồn cập nhật phản hồi cũ, không còn consumer, đã bỏ; luồng phản hồi dùng `FeedbackProvider` thống nhất. Fixtures phản hồi cũ được nạp riêng khi mở phản hồi, không nhúng trong dữ liệu vận hành Admin chung.

## Quyết định dọn dẹp và các giới hạn

- Bỏ các lần bọc `SiteLayout` trùng trong view công khai và skeleton; giữ component chung để các shell còn dùng có thể tái sử dụng.
- Bỏ prop hồ sơ, số tin lưu và lượt đọc dữ liệu được truyền qua các shell nhưng không được sử dụng. Hồ sơ tài khoản vẫn được lấy tại màn cài đặt khi cần.
- Chuyển màn Khám phá khỏi `app` sang `features/home`; route chỉ giữ metadata và ghép view.
- Giữ `error.tsx`, `global-error.tsx`, `not-found.tsx` và các `loading.tsx`: chúng là boundary/trạng thái người dùng cần. Không tạo `template.tsx`, `proxy.ts`, API client hay endpoint giả khi chưa có yêu cầu sử dụng.
- Không thay DB draft. Không chuyển xác thực hay nghiệp vụ lõi vào Next.js. Dữ liệu tài khoản, nội dung Admin/CTV, tin nhắn, thanh toán và lịch hẹn vẫn là mẫu.
- Khi kết nối thật, API phải kiểm tra phiên/RBAC và quyền sở hữu ở server, chỉ trả dữ liệu được phép, có phân trang; không dựa vào guard hoặc lọc tại client. Sau đó chuyển khỏi store mẫu và thiết kế cache/revalidation theo API. `noindex` vẫn bật trong bản xem trước.

## Kiểm tra

`npm run test --workspace=@dwell/web` dùng Node 22 để kiểm tra store mẫu: chia sẻ qua consumer, cập nhật liên tiếp, tách state và gỡ subscriber. CI chạy test cùng format, lint, TypeScript và build. Kiểm tra trình duyệt bổ sung cho điều hướng public, responsive, 404, các thao tác phản hồi và CTV qua nhiều layout.
