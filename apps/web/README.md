# Dwell Web

Web Portal của Dwell dùng Next.js App Router, React và Tailwind CSS v4. Hiện đã có trang chủ `/`, tìm phòng `/search`, chi tiết phòng `/rooms/[id]`, đăng nhập `/login` và đăng ký `/register`; dữ liệu vẫn là mẫu, chưa kết nối Backend REST API.

## Chạy và kiểm tra

Chạy từ thư mục gốc monorepo:

```bash
npm install
npm run dev:web
npm run lint --workspace=@dwell/web
npm run typecheck --workspace=@dwell/web
npm run format:check --workspace=@dwell/web
npm run build --workspace=@dwell/web
```

Để format mã nguồn Web:

```bash
npm run format --workspace=@dwell/web
```

Mở URL mà Next.js in ra, mặc định `http://localhost:3000`. Nếu cổng đã được sử dụng, Next.js chọn cổng khác. Nội dung mẫu đang đặt `noindex`.

## Cấu trúc hiện tại

```text
src/
├── app/                           # Route, metadata, loading và not-found của Next.js
│   ├── layout.tsx                 # Font, CSS toàn cục, metadata mặc định
│   ├── page.tsx                   # Route trang chủ, gọi HomePageView
│   ├── (auth)/                    # Layout tài khoản và routes login, register
│   ├── search/                    # Trang tìm phòng, loading và metadata
│   └── rooms/[id]/                # Route chi tiết, gọi RoomDetailView
├── components/
│   ├── layout/                    # SiteLayout, Header, Footer, MobileNavigation
│   └── ui/                        # DialogAction, SectionHeading, PreviewAction
├── config/
│   └── navigation.ts              # Nội dung điều hướng dùng chung
├── features/
│   ├── auth/                      # View, form đăng nhập/đăng ký, kiểm tra đầu vào
│   ├── home/
│   │   ├── HomePageView.tsx        # Ghép trang và truyền dữ liệu cho các section
│   │   └── components/            # Hero, HomeRentalResults, RecentListings...
│   └── rentals/
│       ├── SearchPageView.tsx      # Trang kết quả và bộ lọc nâng cao
│       ├── RoomDetailView.tsx      # Ghép các phần của trang chi tiết
│       ├── components/
│       │   ├── RoomCard.tsx
│       │   ├── RoomDetailsLink.tsx
│       │   ├── SaveListingButton.tsx
│       │   ├── CostBreakdown.tsx
│       │   ├── (auth)/                    # Layout tài khoản và routes login, register
│   ├── search/            # Form và kết quả tìm kiếm
│       │   └── detail/            # Gallery, chi phí, điều kiện, sidebar...
│       ├── config/                # Lựa chọn bộ lọc, nhãn và icon tiện ích
│       ├── data/
│       │   └── rentals.server.ts  # Đầu mối đọc dữ liệu, chỉ chạy trên server
│       ├── hooks/
│       │   └── useSavedRoom.ts    # Lưu tin trên trình duyệt
│       ├── mocks/                 # Fixtures và truy vấn tạm trên dữ liệu mẫu
│       ├── utils/                 # Tổng phí minh họa, xử lý query URL
│       └── types.ts               # Kiểu riêng cho Web: query, kết quả, thống kê khu vực
└── lib/
    ├── format.ts                  # Định dạng tiền và ngày
    └── routes.ts                  # Tạo URL công khai
```

Các model và API contract dùng chung với API/Mobile vẫn ở `packages/types` (`@dwell/types`). Props, trạng thái giao diện và kiểu query của Web nằm trong Web.

## Quy tắc phụ thuộc

- `app` xử lý phần đặc thù Next.js và gọi các view của feature. Page/layout gốc giữ là Server Components.
- `features/home` có thể ghép các thành phần của `features/rentals`. `rentals` không import ngược `home`.
- `components/layout`, `components/ui`, `lib`, `config` không import feature. Giao diện chung nhận dữ liệu qua props nếu cần.
- Mã ngoài `mocks` và `data` không được import fixtures trực tiếp. Mọi lần đọc dữ liệu đi qua `features/rentals/data/rentals.server.ts`.
- `rentals.server.ts` và fixtures được đánh dấu `server-only`, không được đưa vào Client Components.
- Lọc và sắp xếp hiện tại trong `mocks/rental-source.ts` chỉ mô phỏng kết quả. Khi có Backend, tìm kiếm và xếp hạng thuộc REST API `/api/v1/...`; thay lời gọi ở đầu mối dữ liệu, không đưa Prisma hoặc nghiệp vụ lõi vào Next.js.
- Giữ tiện ích chung ở `lib`; hàm riêng của thuê phòng như `fixedMonthlyCost` ở `features/rentals/utils`.

Các hướng phụ thuộc trên được kiểm tra bằng ESLint. Prettier quản lý định dạng mã nguồn. Không tạo trước `stores`, client API hoặc tính năng mới khi chưa có nhu cầu.

## Các luồng hiện có

- Form trang chủ chuyển sang `/search` với khu vực, loại hình và ngân sách qua query string. URL lọc trực tiếp trên trang chủ vẫn được hỗ trợ; `HomeRentalResults` là server container, truyền kết quả cho `FeaturedListings`.
- Bấm ảnh hoặc tên phòng mở `/rooms/[id]`. Trang mẫu đầy đủ là `/rooms/studio-ben-thanh`; các phòng khác giữ đúng ảnh, giá của mình và ghi “chưa cung cấp” cho phần còn thiếu.
- Gallery lọc khu vực ảnh, xem lớn, dùng phím mũi tên và Escape. Số ảnh lấy từ dữ liệu thực có.
- `useSavedRoom` đồng bộ lưu/bỏ lưu qua `localStorage` giữa trang chủ và chi tiết. Chia sẻ dùng Web Share, clipboard hoặc liên kết sao chép thủ công.
- Liên hệ, báo cáo, xác thực và đăng tin hiện là giao diện thử nghiệm, chưa gửi yêu cầu thật đến Backend.
- Bảng phí và tổng cố định dùng chung `CostBreakdown` / `fixedMonthlyCost`. Studio tính mẫu cho **1 người + 1 xe máy**, tổng 5.000.000 đ/tháng; tiền cọc, điện sử dụng và khoản chưa biết được tách riêng.
- `SiteLayout` dùng Footer đầy đủ cho trang chủ và Footer gọn cho trang chi tiết, loading, not-found.

## Typography và responsive

Cỡ chữ nằm trong các biến `--type-*` ở `src/app/globals.css`, dùng `rem`. Components dùng `text-body`, `text-label`, `text-caption`, `text-card-title`, `text-price`, `section-title`, `hero-title`.

| Màn hình   | Nội dung | Chữ phụ | Chú thích | Lưới phòng |
| ---------- | -------- | ------- | --------- | ---------- |
| Dưới 640px | 16px     | 14px    | 13px      | 1 cột      |
| 640–767px  | 15px     | 14px    | 13px      | 1 cột      |
| 768–1279px | 15px     | 14px    | 13px      | 2 cột      |
| Từ 1280px  | 15px     | 13px    | 12px      | 3 cột      |

Select giữ 16px trên điện thoại/tablet. Sidebar chi tiết xuất hiện từ 1024px; màn hình nhỏ dùng thanh liên hệ đáy có safe area. Điều hướng desktop và hàng tìm kiếm bốn cột xuất hiện từ 1280px.

## Tài sản giao diện

Logo lấy từ mẫu thiết kế được cung cấp. Ảnh minh họa Pexels nằm trong `public/images`; tác giả được lưu cùng dữ liệu ảnh. Font Be Vietnam Pro được lưu local; giấy phép ở `public/licenses/be-vietnam-pro-OFL.txt`.

## Tìm phòng và bộ lọc nâng cao

- Form trang chủ, menu Tìm nhà, liên kết khu vực và footer dẫn đến `/search`.
- Bộ lọc: khu vực, khoảng giá thuê, nhiều loại hình (OR), khoảng diện tích, nội thất, tiện ích (AND), số phòng ngủ và ngày có thể vào ở chậm nhất.
- Sidebar trên desktop; hộp thoại có focus trap, Escape và nút áp dụng trên mobile/tablet. Chỉnh điều kiện rồi bấm **Áp dụng bộ lọc** để cập nhật kết quả.
- Điều kiện và cách sắp xếp được giữ trên URL, hỗ trợ tải lại, chia sẻ, bỏ từng chip và xóa tất cả. Sắp xếp giữ các điều kiện lọc, đổi bộ lọc đưa về trang đầu.
- Khoảng nhập ngược được chặn ở form và chuẩn hóa khi truy cập URL trực tiếp. Giá trị không hợp lệ bị bỏ qua. Tiêu chí chưa có thông tin không được xem là đáp ứng bộ lọc.
- Lưu tìm kiếm chỉ lưu trên trình duyệt qua localStorage, chưa đồng bộ tài khoản hoặc gửi thông báo.
- Số lượng kết quả và phân trang lấy từ fixtures thực tế (6 tin, 6 tin/trang), không hiển thị số lượng giả từ mẫu thiết kế. Khi có API, thay truy vấn mock tại `rentals.server.ts`.

## Giao diện tài khoản

- `/login`, `/register` dùng route group `(auth)` và layout riêng; các view, form, trường nhập liệu và kiểm tra đầu vào nằm trong `features/auth`.
- Header và menu mobile dẫn đến hai trang tài khoản. Mỗi trang có liên kết chuyển qua lại và tiếp tục tìm nhà.
- Đăng ký gồm lựa chọn người thuê/chủ nhà (enum `UserRole` từ `@dwell/types`), họ tên, điện thoại Việt Nam, email, mật khẩu, xác nhận mật khẩu và đồng ý điều khoản. Lựa chọn này là ý định sử dụng trên giao diện, chưa cấp quyền hay tạo tài khoản.
- Form có lỗi theo từng trường, focus trường lỗi đầu tiên, hiện/ẩn mật khẩu và chỉ báo độ mạnh khi đăng ký. Khôi phục mật khẩu là hộp thoại minh họa.
- Đây là giao diện: submit chỉ kiểm tra đầu vào và hiển thị thông báo bản dựng. Không gửi request đăng nhập/đăng ký/OTP, không tạo session, token hoặc ghi thông tin tài khoản vào storage. Chưa kiểm tra email/điện thoại trùng; không hiển thị lỗi tài khoản đã tồn tại giả.
- Khi nối API, xác thực, chính sách mật khẩu, phân quyền và phiên đăng nhập phải được xử lý qua Backend REST độc lập. Những nội dung chính sách hiện chưa hoàn thiện được mở bằng thông báo bản dựng.

## Khu vực tài khoản

- `/account`: tổng quan tin đã lưu, hội thoại chưa đọc, lịch xem phòng và việc cần chú ý.
- `/account/settings`: giao diện thông tin cá nhân, bảo mật, thông báo và quyền riêng tư theo mẫu. Dùng chung shell/sidebar trong `features/account`; trang và layout vẫn là Server Components.
- Avatar trên header mẫu mở menu Tổng quan / Cài đặt tài khoản / Đã lưu. Menu và sidebar có bố cục cho mobile.
- Hồ sơ, phiên và ngày đổi mật khẩu là dữ liệu minh họa từ `features/account/data/account.server.ts`, chưa lấy từ phiên xác thực.
- Form chỉnh sửa tên và mật khẩu chỉ kiểm tra đầu vào, không gửi dữ liệu, cập nhật tài khoản hay xác minh mật khẩu hiện tại. Các chức năng tin nhắn/lịch hẹn còn lại mở thông báo bản dựng.
- Ba lựa chọn thông báo lưu vào localStorage của trình duyệt, đồng bộ giữa các tab; chưa đồng bộ tài khoản và chưa gửi email/thông báo thật.

### Tổng quan người thuê

`/account` dùng `OverviewStats`, `AttentionSection`, `OverviewListingCard` và các hộp xem hoạt động trong `features/account/components`. Các nguồn dữ liệu đi qua `account.server.ts` và `rentals.server.ts`; fixtures hội thoại/lịch hẹn nằm trong `features/account/mocks`.

Ba chỉ số gồm tin đã lưu, hội thoại chưa đọc và lịch sắp tới đã xác nhận. Lịch chờ xác nhận được đếm riêng. Việc cần chú ý gồm hội thoại chưa đọc và lịch đã xác nhận gần nhất; số liệu của mẫu cố định tại 02/11/2026, 10:15 (giờ Việt Nam). Hộp hội thoại/lịch hẹn chỉ đọc dữ liệu minh họa, chưa gửi tin hay cập nhật lịch thực tế. Tin quan tâm mở trang chi tiết hiện có; giá và phí lấy từ model tin đăng dùng chung.

### Tin nhắn liên hệ

- `/account/messages` có 4 hội thoại minh họa, tìm theo người đăng/tên tin (không phân biệt dấu), lọc tất cả/chưa đọc/chờ phản hồi. “Chờ phản hồi” nghĩa là tin thực gửi cuối cùng do người thuê gửi, đang chờ chủ nhà.
- Desktop có danh sách và nội dung song song; mobile chuyển qua lại giữa hai phần. URL `?conversation=<id>` mở đúng hội thoại từ Tổng quan; sidebar và các nút Xem hội thoại đã nối sang trang này.
- Trạng thái đọc chỉ lưu ID hội thoại trên trình duyệt, dùng chung cho badge sidebar, Tổng quan và danh sách. Chưa đồng bộ Backend. Nội dung tin nhắn và mật khẩu không được ghi vào bộ lưu này.
- Nội dung soạn được giữ theo từng hội thoại trong phiên trang. Enter thêm tin minh họa; Shift+Enter xuống dòng và hỗ trợ nhập bằng IME. Tin mới được ghi rõ **chưa gửi**, không tạo request mạng hoặc giả lập phản hồi của chủ nhà; tải lại trang sẽ bỏ tin và bản nháp mới.
- Lịch hẹn trong hội thoại lấy chung fixtures lịch của Tổng quan; nút Hẹn xem phòng hiện mở thông báo bản dựng, chưa gửi yêu cầu thực tế.

### Lịch xem phòng

- `/account/viewings` trình bày lịch theo ngày/trạng thái, với bộ lọc Tất cả, Sắp tới, Chờ xác nhận, Đã hoàn thành và Đã hủy. URL `?status=...` giữ bộ lọc khi tải lại; `?viewing=<id>` đánh dấu và cuộn tới lịch từ Tổng quan/Tin nhắn.
- Dữ liệu lịch dùng chung qua `account.server.ts`. Mẫu hiện có 2 lịch đã xác nhận sắp tới, 1 đề xuất đổi lịch đang chờ thống nhất và 1 buổi đã hoàn thành; chưa có lịch đã hủy. Trạng thái đổi lịch dùng `PENDING` của `@dwell/types` cùng thông tin đề xuất, không giả lập xác nhận hai bên.
- Sidebar, thống kê Tổng quan, mục việc cần chú ý và thẻ lịch trong hội thoại đều dẫn tới trang này. Xem hội thoại mở đúng người đăng/căn nhà; Xem tin mở chi tiết phòng.
- Trạng thái rỗng xuất hiện khi bộ lọc không có kết quả. Bản dựng chỉ đọc dữ liệu minh họa, chưa gửi yêu cầu, xác nhận, hoàn thành hoặc hủy lịch thực tế.
