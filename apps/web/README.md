# Dwell Web

Web Portal của Dwell dùng Next.js App Router, React và Tailwind CSS v4. Hiện đã có trang chủ `/`, tìm phòng `/search`, chi tiết phòng `/rooms/[id]`, đăng nhập `/login` và đăng ký `/register`; xác thực đã kết nối Nest REST API. Tin đăng, tin nhắn, phản hồi và vận hành vẫn dùng dữ liệu mẫu.

## Chạy và kiểm tra

Lỗi, trang 404, trạng thái trống và thông báo dùng bộ component chung. Xem
[quy ước và ví dụ sử dụng](../../docs/web-feedback.md).

Chạy từ thư mục gốc monorepo:

```bash
npm install
npm run dev:web
npm run lint --workspace=@dwell/web
npm run test --workspace=@dwell/web
npm run typecheck --workspace=@dwell/web
npm run format:check --workspace=@dwell/web
npm run build --workspace=@dwell/web
```

Để format mã nguồn Web:

```bash
npm run format --workspace=@dwell/web
```

Mở URL mà Next.js in ra, mặc định `http://localhost:3000`. Nếu cổng đã được sử dụng, Next.js chọn cổng khác. Nội dung mẫu đang đặt `noindex`.

## Cấu trúc và quy tắc phụ thuộc

```text
src/
├── app/
│   ├── layout.tsx                 # HTML, font, provider thực sự dùng toàn ứng dụng
│   ├── (site)/                    # Header công khai dùng chung khi chuyển trang
│   │   ├── (home)/                # Trang chủ + footer đầy đủ
│   │   └── (browse)/              # Tìm kiếm, chi tiết phòng + footer gọn
│   ├── (auth)/                    # Đăng nhập, đăng ký
│   ├── account/                   # Không gian người thuê
│   ├── landlord/                  # Không gian chủ nhà và đăng tin
│   ├── admin/                     # Không gian quản trị
│   ├── collaborator/              # Không gian cộng tác viên
│   ├── dashboard/                 # Điểm vào theo vai trò đã được cấp
│   └── saved/                     # Tin và tìm kiếm đã lưu
├── components/                    # Layout, UI, thông báo và phiên dùng chung
├── features/                      # Mã theo chức năng: home, rentals, account, ...
├── config/                        # Cấu hình dùng chung, không phụ thuộc feature
└── lib/                           # Tiện ích dùng chung, không phụ thuộc feature
```

Các thư mục trong ngoặc là route group và không xuất hiện trong URL. Các kiểu nghiệp vụ dùng chung với API/Mobile vẫn nằm trong `packages/types` (`@dwell/types`); kiểu trạng thái và hiển thị riêng nằm trong feature Web.

- `app` quản lý route, layout, metadata, loading và boundary; view lớn nằm trong `features`.
- `components`, `lib` và `config` không import feature. `rentals` không import `home`.
- Dữ liệu mẫu đi qua `features/*/data`; component không import trực tiếp `mocks`. Khi nối Backend, thay đầu mối dữ liệu bằng REST API và giữ nghiệp vụ lõi trong API.
- Provider phản hồi chỉ được gắn ở route phản hồi/Admin; provider CTV chỉ ở khu vực CTV/Admin CTV. Bộ nhớ mẫu dùng chung giữa các màn trong tab và mất khi tải lại.
- `SavedDataProvider` vẫn ở root vì bookmark và badge xuất hiện ở nhiều route. Đây là dữ liệu mẫu giới hạn, không phải kiến trúc tải dữ liệu thật.

Xem [giải thích layout, nguồn dữ liệu, những gì đã dọn và việc cần làm khi tích hợp Backend](../../docs/web-architecture.md).

## Các luồng hiện có

- Form trang chủ chuyển sang `/search` với khu vực, loại hình và ngân sách qua query string. URL lọc trực tiếp trên trang chủ vẫn được hỗ trợ; `HomeRentalResults` là server container, truyền kết quả cho `FeaturedListings`.
- Bấm ảnh hoặc tên phòng mở `/rooms/[id]`. Trang mẫu đầy đủ là `/rooms/studio-ben-thanh`; các phòng khác giữ đúng ảnh, giá của mình và ghi “chưa cung cấp” cho phần còn thiếu.
- Gallery lọc khu vực ảnh, xem lớn, dùng phím mũi tên và Escape. Số ảnh lấy từ dữ liệu thực có.
- `useSavedRoom` đồng bộ lưu/bỏ lưu qua `localStorage` giữa trang chủ và chi tiết. Chia sẻ dùng Web Share, clipboard hoặc liên kết sao chép thủ công.
- Liên hệ, báo cáo và đăng tin vẫn là giao diện thử nghiệm. Đăng ký/đăng nhập/phiên/đăng xuất đã gọi Backend thật.
- Bảng phí và tổng cố định dùng chung `CostBreakdown` / `fixedMonthlyCost`. Studio tính mẫu cho **1 người + 1 xe máy**, tổng 5.000.000 đ/tháng; tiền cọc, điện sử dụng và khoản chưa biết được tách riêng.
- Route group `(site)` giữ header chung; `(home)` dùng footer đầy đủ, `(browse)` dùng footer gọn. Nội dung loading không tự bọc lại header/footer.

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

- `/login`, `/register` dùng route group `(auth)`; form và validation UX nằm trong `features/auth`.
- Đăng ký gửi tên, email, điện thoại đã chuẩn hóa, password và initialRole TENANT/LANDLORD tới Nest; thành công chuyển về đăng nhập. Mật khẩu tối thiểu 15 ký tự, tối đa 128; không trim mật khẩu.
- Đăng nhập dùng email/password. Lỗi tài khoản đã tồn tại, sai mật khẩu, rate limit hoặc mất kết nối lấy từ API và hiển thị bằng bộ phản hồi chung. Nút submit có trạng thái chờ và chống gửi trùng.
- Quên mật khẩu đã nối API, gửi liên kết qua hàng đợi SMTP. Xem [hướng dẫn thử Mailpit/Gmail](../../docs/backend/07-password-reset.md). Không triển khai tính năng gửi mã qua SIM SMS/OTP (số điện thoại chỉ lưu làm thông tin liên hệ).
- Quyền truy cập lấy từ `/auth/me`; chọn khu vực không tự cấp vai trò mới. Chi tiết transport cookie, refresh và triển khai nằm ở mục Kết nối auth bên dưới.

## Khu vực tài khoản

- `/account`: tổng quan tin đã lưu, hội thoại chưa đọc, lịch xem phòng và việc cần chú ý.
- `/account/settings`: giao diện thông tin cá nhân, bảo mật, thông báo và quyền riêng tư theo mẫu. Dùng chung shell/sidebar trong `features/account`; trang và layout vẫn là Server Components.
- Avatar trên header mẫu mở menu Tổng quan / Cài đặt tài khoản / Đã lưu. Menu và sidebar có bố cục cho mobile.
- Hồ sơ, phiên và ngày đổi mật khẩu là dữ liệu minh họa từ `features/account/data/account.server.ts`, chưa lấy từ phiên xác thực.
- Form chỉnh sửa tên và mật khẩu chỉ kiểm tra đầu vào, không gửi dữ liệu, cập nhật tài khoản hay xác minh mật khẩu hiện tại. Tin nhắn và lịch hẹn có trang riêng; các thao tác mới hiện là bản xem trước.
- Ba lựa chọn thông báo lưu vào localStorage của trình duyệt, đồng bộ giữa các tab; chưa đồng bộ tài khoản và chưa gửi email/thông báo thật.

### Tổng quan người thuê

`/account` dùng `OverviewStats`, `AttentionSection`, `OverviewListingCard` và các liên kết hoạt động trong `features/account/components`. Các nguồn dữ liệu đi qua `account.server.ts` và `rentals.server.ts`; fixtures hội thoại/lịch hẹn nằm trong `features/account/mocks`.

Ba chỉ số gồm tin đã lưu, hội thoại chưa đọc và lịch sắp tới đã xác nhận. Lịch chờ xác nhận được đếm riêng. Việc cần chú ý gồm hội thoại chưa đọc và lịch đã xác nhận gần nhất; số liệu của mẫu cố định tại 02/11/2026, 10:15 (giờ Việt Nam). Liên kết hội thoại/lịch hẹn mở đúng trang chi tiết hoạt động; dữ liệu vẫn là minh họa. Tin quan tâm mở trang chi tiết hiện có; giá và phí lấy từ model tin đăng dùng chung.

### Tin nhắn liên hệ

- `/account/messages` có 4 hội thoại minh họa, tìm theo người đăng/tên tin (không phân biệt dấu), lọc tất cả/chưa đọc/chờ phản hồi. “Chờ phản hồi” nghĩa là tin thực gửi cuối cùng do người thuê gửi, đang chờ chủ nhà.
- Desktop có danh sách và nội dung song song; mobile chuyển qua lại giữa hai phần. URL `?conversation=<id>` mở đúng hội thoại từ Tổng quan; sidebar và các nút Xem hội thoại đã nối sang trang này.
- Trạng thái đọc chỉ lưu ID hội thoại trên trình duyệt, dùng chung cho badge sidebar, Tổng quan và danh sách. Chưa đồng bộ Backend. Nội dung tin nhắn và mật khẩu không được ghi vào bộ lưu này.
- Nội dung soạn được giữ theo từng hội thoại trong phiên trang. Enter thêm tin minh họa; Shift+Enter xuống dòng và hỗ trợ nhập bằng IME. Tin mới được ghi rõ **chưa gửi**, không tạo request mạng hoặc giả lập phản hồi của chủ nhà. Hội thoại/tin minh họa giữ theo tài khoản trên tab; nội dung đang soạn chưa gửi vẫn chỉ nằm trong component.
- Lịch hẹn trong hội thoại lấy chung fixtures lịch của Tổng quan; nút Hẹn xem phòng mở form ngày, giờ Việt Nam và ghi chú. Form kiểm tra thời gian tương lai, giữ dữ liệu để xem trước và chưa gửi yêu cầu thực tế.

### Lịch xem phòng

- `/account/viewings` trình bày lịch theo ngày/trạng thái, với bộ lọc Tất cả, Sắp tới, Chờ xác nhận, Đã hoàn thành và Đã hủy. URL `?status=...` giữ bộ lọc khi tải lại; `?viewing=<id>` đánh dấu và cuộn tới lịch từ Tổng quan/Tin nhắn.
- Dữ liệu lịch dùng chung qua `account.server.ts`. Mẫu hiện có 2 lịch đã xác nhận sắp tới, 1 đề xuất đổi lịch đang chờ thống nhất và 1 buổi đã hoàn thành; chưa có lịch đã hủy. Trạng thái đổi lịch dùng `PENDING` của `@dwell/types` cùng thông tin đề xuất, không giả lập xác nhận hai bên.
- Sidebar, thống kê Tổng quan, mục việc cần chú ý và thẻ lịch trong hội thoại đều dẫn tới trang này. Xem hội thoại mở đúng người đăng/căn nhà; Xem tin mở chi tiết phòng.
- Trạng thái rỗng xuất hiện khi bộ lọc không có kết quả. Bản dựng chỉ đọc dữ liệu minh họa, chưa gửi yêu cầu, xác nhận, hoàn thành hoặc hủy lịch thực tế.

### Giao diện thống nhất cho người thuê

- Tổng quan, Tin nhắn, Lịch xem, Cài đặt và Đã lưu dùng chung `AccountShell` / `AccountSidebar`. Trang tìm kiếm và chi tiết phòng giữ bố cục công khai.
- Desktop có sidebar 232px; mobile dùng lưới điều hướng đầy đủ, không cần cuộn ngang để tìm mục. Trạng thái trang hiện tại và badge tin nhắn dùng cùng nguồn dữ liệu.
- Hội thoại trên mobile mở toàn màn hình, có nút quay lại danh sách và ô soạn ở đáy. Viewport hỗ trợ bàn phím thu nhỏ vùng nội dung; nhập liệu giữ 16px để tránh tự zoom.
- Đã lưu dùng typography chung, tab tách riêng tin/tìm kiếm. So sánh hỗ trợ tối đa 3 căn, bảng cuộn ngang với cột tiêu chí cố định; chỉ ghi tổng cố định đã biết và giữ riêng tiền cọc/khoản chưa cung cấp.
- `DialogSurface` dùng native dialog cho so sánh, liên hệ và đề xuất lịch: focus trap, Escape, trả focus về nút mở, giới hạn theo chiều cao màn hình. Liên hệ không dùng số điện thoại chủ nhà giả dùng chung cho mọi tin.
- Tất cả vẫn thuộc luồng người thuê và dữ liệu giao diện mẫu. Khu vực chủ nhà có dashboard riêng tại `/landlord`; chưa kết nối API xác thực/gửi lịch.

## Khu vực chủ nhà (giao diện mẫu)

- `/landlord`: Tổng quan, chỉ số tính từ cùng danh sách tin/liên hệ; việc cần bổ sung mở đúng bước chỉnh sửa.
- `/landlord/listings`: sáu bộ lọc trạng thái, xem tin công khai hoặc xem trước, sửa tin, nhân bản, ẩn/hiện, gia hạn mẫu và xóa có xác nhận. Thay đổi chỉ nằm trong phiên giao diện, không sửa dữ liệu công khai hoặc tạo giao dịch.
- `/landlord/listings/new`: form 7 bước dùng chung cho tạo/sửa (`?edit=<id>&step=<1..7>`). Loại hình/địa điểm → căn nhà → ảnh/video → phí → điều kiện → liên hệ/xem lại → gửi mẫu để duyệt.
- `/landlord/messages`: tìm/lọc hội thoại, phản hồi minh họa, đề xuất lịch cho người thuê xác nhận, xem/hủy lịch mẫu. Tin mới ghi rõ chưa gửi; không tự xác nhận hai bên.
- `/landlord/settings`: hồ sơ, liên hệ từng tin, bảo mật, thông báo và quy trình xác nhận xóa tài khoản mẫu. Không thay đổi tài khoản thực.
- `/landlord/plans`: lượt miễn phí/đã mua mẫu, lượt dành cho tin chờ duyệt, giá combo minh họa, lịch sử sử dụng/thanh toán. Mua gói bị vô hiệu hóa vì giá chưa được phê duyệt và chưa kết nối thanh toán.
- `/landlord/guide`: checklist chuẩn bị, hướng dẫn tương tác theo 7 bước, FAQ và liên kết vào các trang quản trị.

`features/landlord/data/landlord.server.ts` ghép tin từ đầu mối rentals với fixtures chủ nhà; các page/layout là Server Components. `LandlordProvider` giữ trạng thái bản xem trước theo tài khoản trên tab qua sessionStorage, hỗ trợ tải lại và chuyển vai trò. Các model Web dựa trên shared types, trạng thái tin đăng được tách khỏi trạng thái vật lý `RoomStatus`. Header/menu và nút đăng tin dẫn đến khu vực mới; sidebar người thuê vẫn được giữ riêng.

### Bản nháp và media

Nút Lưu nháp và tự lưu sau 30 giây ngừng nhập dùng `sessionStorage` trên tab hiện tại, không lưu trên tài khoản. Các thông tin liên hệ/địa chỉ người dùng tự nhập nằm trong bản nháp cục bộ; không có token hoặc mật khẩu trong đó. Ảnh/video dùng object URL, không tải lên máy chủ và cần chọn lại sau khi tải lại trang. Object URL được thu hồi khi rời khu vực chủ nhà.

Ảnh kiểm tra loại tệp, dung lượng tối đa 10 MB, kích thước tối thiểu 1280 × 720 px và trùng nội dung giữa các góc chụp bằng SHA-256. Video MP4 kiểm tra giới hạn 150 MB, thời lượng 30–60 giây và độ phân giải tối thiểu 1920 × 1080. Đây là kiểm tra kỹ thuật trên trình duyệt; chưa kiểm duyệt nội dung, codec, bản quyền hoặc xác minh căn nhà. Form giữ chung ngày nhận phòng, giờ giấc, thú cưng và nấu ăn giữa bước 2/5.

Bản xem trước tính riêng các khoản cố định hằng tháng, với cơ sở 1 người/1 xe. Tiền cọc, phí sử dụng, thỏa thuận, khoản một lần và chưa cung cấp không gộp vào tổng. Cọc để trống vẫn hiển thị Chưa cung cấp. Gửi tin mẫu kiểm tra lại cả 6 bước trước, sau đó thêm vào danh sách Chờ duyệt trong phiên; không có request gửi duyệt, trừ lượt hoặc công khai thật. Khi kết nối hệ thống, những nghiệp vụ này phải thực hiện qua Backend REST độc lập.

## Phiên thật và dữ liệu nghiệp vụ mẫu

Bắt đầu từ `/register` rồi `/login`. `/dashboard` điều hướng theo vai trò đã được cấp; trang cần đăng nhập giữ `next` để quay lại sau khi xác thực. Đăng xuất thu hồi phiên trong Nest và xóa cookie Web. Admin/CTV cần được cấp vai trò, không có nút đăng nhập nhân sự mẫu.

Danh tính tài khoản lấy từ Nest; các nội dung sau vẫn là dữ liệu mẫu theo tài khoản:

- Tin và tìm kiếm đã lưu: một `SavedDataProvider` dùng chung ở root, dữ liệu localStorage theo tài khoản. Bookmark trang chủ/chi tiết, trang Đã lưu, Tổng quan và badge sidebar đọc cùng nguồn. Khách có thể lưu trên thiết bị; sau đăng nhập các mục khách lưu được chuyển vào tài khoản và xóa khỏi vùng khách. Hai tài khoản mẫu có dữ liệu sẵn, tài khoản đăng ký mới bắt đầu trống.
- Tìm kiếm: lưu đúng URL bộ lọc, hiển thị trong tab Tìm kiếm đã lưu; chạy lại, xóa và bật/tắt thông báo giữ sau tải lại, chưa gửi thông báo thật.
- Bookmark schema cũ `dwell:saved:<roomId>` được chuyển sang nguồn mới khi mở ứng dụng. Ảnh trên trang Đã lưu dùng asset local của chính tin, không dùng URL ảnh ngoài hoặc mượn ảnh căn khác. Tổng chi phí lấy từ dữ liệu tin hiện tại.
- Hội thoại và quản lý tin: dữ liệu minh họa trên sessionStorage được tách theo tài khoản. Liên hệ từ chi tiết phòng mở đúng hội thoại; phòng chưa có hội thoại tạo mục mới. Các tin nhắn minh họa giữ khi tải lại, vẫn ghi rõ chưa gửi. Quản lý tin chủ nhà giữ trạng thái qua tải lại và đổi vai trò. Media object URL không được khôi phục: dùng placeholder, cần chọn lại tệp nếu tiếp tục chỉnh sửa.
- Bản nháp chủ nhà: khóa theo tài khoản và từng tin, tránh đọc nhầm bản nháp khi đổi tài khoản. Nội dung vẫn chỉ lưu cục bộ.

Các segment quản lý dùng `instant = false` theo tài liệu Next.js đang cài vì trạng thái phiên trên client được khôi phục sau hydration. Điều này tránh dev overlay `instant-unrendered-segment` khi guard chưa render nội dung; chưa thay đổi rendering của trang tìm kiếm/chi tiết công khai. Khi nối dữ liệu nghiệp vụ thật cần xác thực/phân quyền trước khi đọc/render dữ liệu riêng tư trên server, không chỉ dựa vào chốt giao diện.

## Khu vực quản trị

Giao diện mẫu tại `/admin/users` và `/admin/moderation`, gồm hồ sơ người dùng với
năm tab, ghi chú nội bộ, lịch sử quản trị và luồng kiểm duyệt tin đăng. Xem
[đường dẫn, tương tác và giới hạn bản mẫu](../../docs/admin-preview.md).

## Khu vực cộng tác viên

Mở `/collaborator` để xem công việc, lịch dẫn khách, lịch sử và cài đặt của CTV.
Phía quản trị tại `/admin/collaborators` dùng chung trạng thái mẫu khi điều hướng
client. Xem [hướng dẫn bản mẫu CTV](../../docs/collaborator-preview.md) để thử các luồng.

## Tìm trọ quanh công ty và phản hồi

Mở `/account/search` để tìm trong bán kính 5 km trên bản đồ và danh sách.
Người thuê gửi phản hồi tại `/account/feedback`, chủ nhà tại `/landlord/feedback`;
Admin xử lý tại `/admin/feedback` với trạng thái mẫu dùng chung khi điều hướng.
Xem [cách thử và phạm vi dữ liệu mẫu](../../docs/workplace-feedback-preview.md).

## Điều hướng và thao tác từ đầu đến cuối

Từ trang chủ, bấm **Khu vực** (biểu tượng hai mũi tên trên điện thoại) → **Tất cả chức năng**. Không cần nhập URL riêng cho từng khu vực. Xem [hướng dẫn thao tác liên tục và phạm vi logic mẫu](../../docs/connected-preview.md).

## Icon, màu và trạng thái dùng chung

Import icon từ `@/components/ui/icons`; dùng token màu ngữ nghĩa và `StatusBadge`, `Alert`, `FieldError` cho trạng thái. Xem [quy chuẩn giao diện chung](../../docs/web-design-system.md). Trang tài chính dùng cùng chiều rộng vùng nội dung với các trang quản trị khác.

## Kết nối auth với Nest API

Chạy Nest bằng `npm run dev:api`, Web bằng `npm run dev:web`. Biến **server-only** `API_BASE_URL` trong `apps/web/.env.local` mặc định cho local là `http://127.0.0.1:4000/api/v1`. Khi deploy Web lên Vercel phải cấu hình biến này thành URL HTTPS của Nest đã triển khai; Vercel không truy cập được backend trên máy tính cá nhân.

Luồng: form → Next Route Handler `/api/auth/*` → Nest `/api/v1/auth/*`. Route Handler chỉ chuyển tiếp HTTP và quản lý cookie cho trình duyệt. Nest giữ validation, hashing, kiểm tra vai trò, session và transaction; không truy cập database từ Web, không dùng Server Actions cho nghiệp vụ. Mobile/Swagger tiếp tục gọi trực tiếp Nest bằng JWT.

Token chỉ lưu trong cookie HttpOnly, SameSite=Lax, Secure khi production, scope `/api/auth`; không gửi token về JSON cho JavaScript, không lưu token trong localStorage/sessionStorage. Client chỉ giữ thông tin user trong bộ nhớ và vai trò hiển thị đã được cấp. Cookie requests dùng custom header, POST kiểm tra Origin để chống CSRF. Không log password/token.

Đăng ký thành công chuyển về login với email được điền sẵn. Login dùng email/password; bỏ các nút đăng nhập mẫu và lối OTP giả. Client khôi phục phiên từ `/api/auth/session` khi tải lại/hiện tab và định kỳ; nếu access hết hạn, lớp chuyển tiếp gọi refresh rồi đổi cookie. Các thao tác phiên được tuần tự hóa; Web Locks phối hợp giữa các tab trên trình duyệt hỗ trợ. Không tự retry refresh sau lỗi mạng vì backend áp dụng replay detection nghiêm; có thể cần đăng nhập lại nếu mất response refresh.

Đăng xuất chỉ xóa cookie sau khi API thu hồi phiên thành công (hoặc phiên đã không còn hợp lệ). Khi backend không kết nối được, Web hiển thị lỗi và cho thử lại. Profile editor chưa có API cập nhật nên chỉ thông báo chưa hỗ trợ; không sửa tên tài khoản giả trong localStorage.

`RequireSession` là chốt giao diện theo vai trò DB, không phải ranh giới bảo mật cho dữ liệu server. Các endpoint Nest nhạy cảm vẫn phải có guard và kiểm tra quyền sở hữu. Hiện các vùng nghiệp vụ khác chỉ render dữ liệu mẫu; khi nối dữ liệu thật phải kiểm tra phiên/phân quyền trước truy vấn/render riêng tư ở server. Role chọn trên UI không cấp thêm quyền; admin/CTV không được tự đăng ký qua form công khai.

Giới hạn triển khai: Throttler của Nest hiện dùng IP mà backend thấy; qua proxy Next cần thiết kế trusted proxy/client IP và quota chia sẻ phù hợp trước khi chạy nhiều người dùng/instance. Cấu hình hiện đủ cho phát triển local, không tự tin cậy X-Forwarded-For từ Internet. Cookie host-only giúp phiên Web gắn domain Web; cấu hình API không cần browser CORS để lớp chuyển tiếp server gọi Nest.

## Menu tài khoản và điều hướng

Menu tài khoản mở khi rê chuột trên máy tính; chạm/click hoặc Enter/Space vẫn mở được, Escape/click bên ngoài đóng menu. Đã bỏ trang liệt kê luồng `/explore`, nút Chuyển khu vực thử nghiệm và bộ chọn giả lập trạng thái dữ liệu CTV. Điều hướng nghiệp vụ qua menu/sidebars đúng vai trò được cấp; các dữ liệu nghiệp vụ chưa có API vẫn được ghi rõ là mẫu.
