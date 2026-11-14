# Dwell Web

Web Portal của Dwell dùng Next.js App Router, React và Tailwind CSS v4. Xác thực, tin đăng chủ nhà, kiểm duyệt và danh sách phòng công khai đã kết nối Nest REST API. Tin nhắn, phản hồi và một số phần vận hành vẫn dùng dữ liệu mẫu.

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

Mở URL mà Next.js in ra, mặc định `http://localhost:3000`. Nếu cổng đã được sử dụng, Next.js chọn cổng khác. Bản local và nội dung mẫu luôn đặt `noindex`.

Mặc định trang chủ/tìm kiếm đọc API thật. Đặt `API_BASE_URL` trong `apps/web/.env.local` thành URL backend đã deploy (ví dụ `https://your-api.example/api/v1`) hoặc `http://127.0.0.1:4000/api/v1` khi chạy API local bằng `npm run dev:api` ở terminal khác. Web local gọi được backend đã deploy; không bắt buộc chạy cả hai local. Backend được chọn cần module listings và DB đã áp dụng các migration hiện tại, bao gồm PostGIS. Khi API không chạy, web hiển thị thông báo kết nối và nút thử lại; không giả thành danh sách trống hoặc tự chuyển sang dữ liệu mẫu.

Nếu chỉ xem giao diện với dữ liệu mẫu và không chạy API tin đăng, dùng chế độ preview tường minh:

```bash
RENTALS_DATA_SOURCE=preview npm run dev:web
```

Hoặc đặt `RENTALS_DATA_SOURCE=preview` trong `apps/web/.env.local` rồi khởi động lại web. Bỏ thiết lập này để dùng dữ liệu thật. Preview chỉ thay nguồn tin công khai, không thay backend đăng nhập hay lưu tin chủ nhà.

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
│   └── saved/                     # Tin đã lưu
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

- Form trang chủ chuyển sang `/search` với tỉnh/thành, loại hình và mức giá thuê tối đa theo tháng qua query string. Ô địa điểm lấy danh sách tỉnh/thành từ facet `/rentals/areas`; hàng **Tìm nhanh** dùng quận/huyện của dữ liệu cũ hoặc phường/xã của mô hình hành chính 2 cấp. Dropdown hỗ trợ click ngoài, Escape và phím mũi tên, với chuyển động tôn trọng `prefers-reduced-motion`. URL lọc trực tiếp trên trang chủ vẫn được hỗ trợ; các section tải dữ liệu phía server và truyền kết quả cho component hiển thị.
- Thanh tìm nhanh trên `/search` dùng chung `SearchFormFields` với trang chủ. Khi tìm lại, các điều kiện nâng cao ngoài địa điểm, loại hình và mức giá vẫn được giữ bằng hidden query inputs; chọn loại hình ở thanh này chuẩn hóa về nhóm `PropertyType` dùng chung cho Web và API.
- Mức giá thuê nhanh dùng các trần phổ biến từ 2 đến 30 triệu/tháng và hiển thị theo dạng **Dưới …/tháng**. Một trần giá tùy chỉnh từ sidebar hoặc URL được chèn vào đúng thứ tự để thanh tìm kiếm luôn phản ánh điều kiện hiện tại.
- Trang `/search` dùng cùng vùng nội dung tối đa 1216 px của website. Kết quả luôn hiển thị hai card mỗi hàng trên tablet/desktop và một card trên điện thoại; sidebar desktop rộng 280 px. Card kết quả giữ ảnh 4:3, phần chi phí nằm sát đáy và ghi chú chi phí đi cùng ngày cập nhật. **Tin đăng nổi bật** dùng cùng mẫu card này; mỗi card ưu tiên ba tiện ích phổ biến nhất mà tin có rồi gom phần còn lại vào huy hiệu `+N`.
- Bấm ảnh hoặc tên phòng mở `/rooms/[id]` theo ID tin đang công khai. Chế độ preview tường minh có trang mẫu `/rooms/studio-ben-thanh`. Các trường chưa khai báo hiển thị “Chưa cung cấp”.
- Gallery lọc khu vực ảnh, xem lớn, dùng phím mũi tên và Escape. Video đã xuất bản mở trong cùng hộp thoại, có controls, preload="none", không autoplay; đóng hộp thoại sẽ dừng phát.
- `useSavedRoom` đồng bộ lưu/bỏ lưu qua `localStorage` giữa trang chủ và chi tiết. Chia sẻ dùng Web Share, clipboard hoặc liên kết sao chép thủ công.
- Đăng tin, kiểm duyệt, công khai và xác thực đã nối REST API. Liên hệ và báo cáo vẫn là giao diện thử nghiệm.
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
- Chế độ API lấy số lượng và phân trang từ REST, 12 tin/trang. Chế độ preview dùng fixtures riêng; không tự fallback sang fixtures khi API lỗi.

## Giao diện tài khoản

- `/login`, `/register` dùng route group `(auth)`; form và validation UX nằm trong `features/auth`.
- Đăng ký gửi tên, email, điện thoại đã chuẩn hóa, password và initialRole TENANT/LANDLORD tới Nest; thành công chuyển về đăng nhập. Mật khẩu tối thiểu 15 ký tự, tối đa 128; không trim mật khẩu.
- Đăng nhập dùng email/password. Lỗi tài khoản đã tồn tại, sai mật khẩu, rate limit hoặc mất kết nối lấy từ API và hiển thị bằng bộ phản hồi chung. Nút submit có trạng thái chờ và chống gửi trùng.

Toast dùng một câu ngắn nêu kết quả hoặc việc cần làm, thường tối đa 36 ký tự. Tên người, mã giao dịch, tên gói và nội dung chat nằm ở màn hình liên quan; lỗi chi tiết của form hiển thị ngay trong form. Thông báo lỗi API dùng câu ngắn theo mã lỗi đã biết. Toast không dùng ellipsis; trường hợp nội dung ngoài dự kiến, màn hình hẹp hoặc phóng to chữ được xuống dòng để đọc đầy đủ. Khi Web chạy tại cổng 3001, chạy `node apps/web/tests/toast-notifications.browser.mjs` từ root để kiểm tra thông báo một dòng ở 320/375/768/1440px và khả năng hiển thị nội dung dài; đổi cổng bằng `WEB_TEST_URL`.

- Quên mật khẩu đã nối API, gửi liên kết qua hàng đợi SMTP. Xem [hướng dẫn thử Mailpit/Gmail](../../docs/backend/07-password-reset.md). Không triển khai tính năng gửi mã qua SIM SMS/OTP (số điện thoại chỉ lưu làm thông tin liên hệ).
- Quyền truy cập lấy từ `/auth/me`; chọn khu vực không tự cấp vai trò mới. Chi tiết transport cookie, refresh và triển khai nằm ở mục Kết nối auth bên dưới.

## Khu vực tài khoản

- `/account`: tổng quan tin đã lưu, hội thoại chưa đọc, lịch xem phòng và việc cần chú ý.
- `/account/settings`: giao diện thông tin cá nhân, bảo mật, thông báo và quyền riêng tư theo mẫu. Dùng chung shell/sidebar trong `features/account`; trang và layout vẫn là Server Components.
- Avatar trên header mẫu mở menu Tổng quan / Cài đặt tài khoản / Đã lưu. Menu và sidebar có bố cục cho mobile.
- Hồ sơ, phiên và ngày đổi mật khẩu là dữ liệu minh họa từ `features/account/data/account.server.ts`, chưa lấy từ phiên xác thực.
- Form chỉnh sửa tên và mật khẩu chỉ kiểm tra đầu vào, không gửi dữ liệu, cập nhật tài khoản hay xác minh mật khẩu hiện tại. Tin nhắn và lịch hẹn có trang riêng, đọc/ghi qua REST API.
- Ba lựa chọn thông báo lưu vào localStorage của trình duyệt, đồng bộ giữa các tab; chưa đồng bộ tài khoản và chưa gửi email/thông báo thật.

### Tổng quan người thuê

`/account` dùng `OverviewStats`, `AttentionSection`, `OverviewListingCard` và các liên kết hoạt động trong `features/account/components`. Các nguồn dữ liệu đi qua `account.server.ts` và `rentals.server.ts`; fixtures hội thoại/lịch hẹn nằm trong `features/account/mocks`.

Ba chỉ số gồm tin đã lưu, hội thoại chưa đọc và lịch sắp tới đã xác nhận. Lịch chờ xác nhận được đếm riêng. Việc cần chú ý gồm hội thoại chưa đọc và lịch đã xác nhận gần nhất; số liệu của mẫu cố định tại 02/11/2026, 10:15 (giờ Việt Nam). Liên kết hội thoại/lịch hẹn mở đúng trang chi tiết hoạt động; dữ liệu vẫn là minh họa. Tin quan tâm mở trang chi tiết hiện có; giá và phí lấy từ model tin đăng dùng chung.

### Tin nhắn liên hệ

- `/account/messages` tải hội thoại qua REST API, hỗ trợ tìm theo người đăng/tên tin và lọc tất cả/chưa đọc/chờ phản hồi. Danh sách duyệt các trang cursor, không dừng ở 50 hội thoại.
- Desktop có danh sách và nội dung song song; mobile chuyển qua lại giữa hai phần. URL `?conversation=<id>` mở đúng hội thoại.
- Tin nhắn và trạng thái đã đọc đồng bộ Backend. Nội dung đang soạn được giữ theo hội thoại trong component; gửi dùng API và nhận cập nhật WebSocket.
- Mở chat tải 50 tin gần nhất. Nút **Tải tin nhắn cũ hơn** tải tiếp, loại trùng và giữ vị trí cuộn; lỗi tải có nút thử lại.
- Nút Hẹn xem phòng tạo đề xuất giờ tương lai qua API. Tin không còn hợp lệ không hiển thị nút hẹn; Backend kiểm tra lại khi tạo/xác nhận/đổi lịch.

### Lịch xem phòng

- `/account/viewings` đọc lịch thật qua API, với bộ lọc Tất cả, Sắp tới, Chờ xác nhận, Đã hoàn thành và Đã hủy. URL `?status=...` giữ bộ lọc; `?viewing=<id>` đánh dấu lịch.
- Danh sách tải tiếp cursor, không bỏ lịch khi tài khoản có hơn 100 lịch hẹn. Preview chỉ được thêm khi cấu hình nguồn dữ liệu preview.
- Hai bên có thể đề xuất/đổi giờ; bên nhận đề xuất xác nhận hoặc từ chối. Chủ nhà có thể hoàn thành lịch đã xác nhận. Cập nhật dùng version để phát hiện tranh chấp.
- Không xác nhận đề xuất đã qua giờ; người dùng có thể đổi lịch. Xem quy tắc API và kiểm thử tại [hội thoại và lịch xem phòng](../../docs/backend/12-communications.md).

### Giao diện thống nhất cho người thuê

- Tổng quan, Tin nhắn, Lịch xem, Cài đặt và Đã lưu dùng chung `AccountShell` / `AccountSidebar`. Trang tìm kiếm và chi tiết phòng giữ bố cục công khai.
- Desktop có sidebar 232px; mobile dùng lưới điều hướng đầy đủ, không cần cuộn ngang để tìm mục. Trạng thái trang hiện tại và badge tin nhắn dùng cùng nguồn dữ liệu.
- Hội thoại trên mobile mở toàn màn hình, có nút quay lại danh sách và ô soạn ở đáy. Viewport hỗ trợ bàn phím thu nhỏ vùng nội dung; nhập liệu giữ 16px để tránh tự zoom.
- Đã lưu dùng typography chung, tab tách riêng tin/tìm kiếm. So sánh hỗ trợ tối đa 3 căn, bảng cuộn ngang với cột tiêu chí cố định; chỉ ghi tổng cố định đã biết và giữ riêng tiền cọc/khoản chưa cung cấp.
- `DialogSurface` dùng native dialog cho so sánh, liên hệ và đề xuất lịch: focus trap, Escape, trả focus về nút mở, giới hạn theo chiều cao màn hình. Liên hệ không dùng số điện thoại chủ nhà giả dùng chung cho mọi tin.
- Người thuê và chủ nhà dùng chung REST API cho tin nhắn/lịch xem phòng; khu vực chủ nhà có dashboard riêng tại `/landlord`.

## Khu vực chủ nhà

- `/landlord`: tổng quan tin từ API; thống kê lượt xem/liên hệ chưa kết nối.
- `/landlord/listings`: xem/sửa/nhân bản, ẩn/hiện, gia hạn và lưu trữ tin qua API. Bản đang công khai tách biệt với revision gửi duyệt. Bản sửa được duyệt có thao tác **Áp dụng bản cập nhật** ngay cả khi tin cũ vẫn hiển thị.
- `/landlord/listings/new`: form 6 bước, tạo/sửa bằng `?edit=<id>&step=<1..6>`, lưu nháp và gửi duyệt thật. Chỉ revision gửi duyệt mới nhất được approved mới có thể công khai. Gửi duyệt chưa trừ lượt; công khai lần đầu/gia hạn sau hết hạn bắt đầu kỳ 30 ngày và trừ một lượt. Sửa và áp dụng bản sửa trong kỳ giữ nguyên hạn, trạng thái ẩn/hiện, không trừ lượt. Ẩn/hiện không dừng thời hạn; retry không trừ lại.
- `/landlord/plans`: số dư miễn phí lấy từ API, gói mua/thanh toán chưa kết nối. Lịch sử hiện là hoạt động từ danh sách tin đang tải, chưa phải ledger phân trang đầy đủ.
- `/landlord/messages` gửi/nhận tin nhắn và quản lý lịch xem phòng qua API, dùng chung cơ chế tải thêm lịch sử với người thuê.
- `/landlord/guide`: checklist và hướng dẫn theo các bước hiện có.

`LandlordProvider` đọc tin có JWT qua BFF, backend kiểm tra owner. Dashboard hiện tải tối đa 50 tin; cần nối phân trang server trước khi dùng vượt giới hạn này. Trang sửa tải riêng theo ID.

### Bản nháp và media

**Lưu nháp** lưu nội dung form, bước hiện tại và tham chiếu asset theo tài khoản/ID nháp trong `localStorage`; không lưu File/base64, blob URL, URL upload, password hoặc token. Khi đủ ảnh/video và đã xác nhận quyền sử dụng, sang bước 4 tự tải trực tiếp lên R2 với tối đa hai file đồng thời rồi gọi media complete để worker xử lý. Không cần nút bắt đầu tải hoặc bảng điều khiển tải riêng. Người dùng tiếp tục điền các bước sau trong lúc xử lý. Lưu nháp chờ các lượt tải đang chạy, thử lại file lỗi và chỉ báo thành công khi đã giữ đủ tham chiếu tệp; mở lại nháp sẽ đọc media qua API theo tài khoản và cập nhật preview khi worker hoàn tất. Chọn file ở bước 3 chưa tự tải; nháp lưu trước bước 4 vẫn cần chọn lại tệp chưa tải. Đóng editor hủy upload còn chạy; worker đã nhận tệp tiếp tục xử lý. Tệp staging chưa xử lý có hạn một giờ; output READY được tái sử dụng khi mở nháp. Chỉ bấm Gửi tin ở bước cuối mới tạo snapshot listing/submission và gửi duyệt, tái sử dụng asset đã tải và cấp link theo lô cho tệp còn thiếu.

Video được preview trực tiếp qua URL local. Khi trình duyệt không giải mã được hình (ví dụ MOV HEVC trên Ubuntu), Web tạo bản xem trước H.264/AAC trong Web Worker; trên thiết bị cảm ứng chỉ chạy khi người dùng bấm tạo bản xem trước, tránh làm chậm lúc chọn file. File gốc giữ nguyên; việc tạo preview không upload. Chỉ nhánh này tải core WASM khoảng 31 MiB, dùng cache theo phiên bản; tác vụ tự hủy khi thay/xóa file hoặc rời trình đăng tin, tiếp tục khi chuyển bước trong cùng form. `predev`/`prebuild` tự chuẩn bị tài nguyên cùng origin, không cần thêm env. Xem hướng dẫn `test:video-browser` trong [tài liệu kiểm thử](../../docs/backend/10-test-deployed-listings.md).

Ảnh tối đa 10 MB, tối thiểu 1280 × 720 px. SHA-256 được tái sử dụng cho cùng File từ bước chọn ảnh đến upload. Video MP4/MOV H.264/HEVC tối đa 150 MB, không giới hạn thời lượng, tối thiểu HD 720p ngang hoặc dọc và tối đa 4K. Worker xử lý metadata xoay và giữ tỷ lệ. Browser upload trực tiếp prefix staging/v2/ trong một bucket R2 public, tối đa ba file đồng thời, video bắt đầu sớm. Worker ghi output một lần vào media/; URL ổn định từ khi READY, duyệt/công khai không di chuyển file. Worker kiểm tra lại hash/nội dung, nén WebP hoặc chuyển mã tối đa HD 720p/30fps, không phóng to video; API không chạy ffmpeg. Đọc/ghi video dùng stream qua file tạm. Admin kiểm duyệt nội dung độc lập với kiểm tra kỹ thuật.

Bản xem trước tính riêng các khoản cố định hằng tháng theo cơ sở 1 người/1 xe; cọc, phí sử dụng và khoản chưa cung cấp không gộp vào tổng. Gửi duyệt tạo snapshot bất biến trong DB; sửa nháp không sửa snapshot đang duyệt hoặc publication cũ. Xem [triển khai và giới hạn module 08](../../docs/backend/08-landlord-listings.md).

## Phiên thật và dữ liệu nghiệp vụ mẫu

Bắt đầu từ `/register` rồi `/login`. `/dashboard` điều hướng theo vai trò đã được cấp; trang cần đăng nhập giữ `next` để quay lại sau khi xác thực. Đăng xuất thu hồi phiên trong Nest và xóa cookie Web. Admin/CTV cần được cấp vai trò, không có nút đăng nhập nhân sự mẫu.

Danh tính tài khoản, tin đã lưu, hội thoại/lịch hẹn và tin chủ nhà lấy từ Nest:

- Tin đã lưu: một `SavedDataProvider` dùng chung ở root. Bookmark trang chủ/chi tiết, trang Đã lưu, Tổng quan và badge sidebar đọc cùng nguồn. Khách có thể lưu tạm trên thiết bị; tài khoản TENANT đọc/ghi PostgreSQL qua REST API và nhận lại dữ liệu trên thiết bị khác. Sau đăng nhập, các mục khách hợp lệ được nhập vào tài khoản rồi xóa khỏi vùng khách. API tải 12 tin mỗi trang khi người dùng chuyển trang.
- Trang Đã lưu mặc định là danh sách, có nút nổi bật “Xem trên bản đồ” mở DialogSurface riêng; không có nút Danh sách. Leaflet chỉ tải khi mở cửa sổ, dùng tọa độ public summary; các điểm gần nhau được gom theo mức zoom. Bản đồ tải 50 tin mỗi lượt qua cùng API saved, có nút tải thêm và thử lại. Chỉ khi chọn tin mới gọi BFF `/api/rentals/:id` → REST API public detail để hiện ảnh, giá, thông tin căn nhà và đầy đủ địa chỉ; không lưu toàn bộ detail vào localStorage. Tin thiếu tọa độ vẫn xem được trong Danh sách. Snapshot cục bộ giữ tọa độ công khai hợp lệ.
- Bookmark schema cũ `dwell:saved:<roomId>` được chuyển sang provider khi mở ứng dụng. API chỉ trả public summary của tin còn công khai và phòng `AVAILABLE`; không lưu contact hoặc gallery; có giữ địa chỉ đường phố đã công khai. Xem [tài liệu module người thuê](../../docs/backend/11-tenant-saved.md).
- Hội thoại/lịch hẹn: REST API kiểm tra người tham gia, trạng thái phòng/tin và version lịch; WebSocket cập nhật trực tiếp, phiên bị thu hồi không tiếp tục nhận dữ liệu.
- Bản nháp chủ nhà: nút Lưu nháp lưu localStorage, tách theo tài khoản/tin. Chỉ xác nhận gửi ở bước cuối mới ghi server.

Các segment quản lý dùng `instant = false` theo tài liệu Next.js đang cài vì trạng thái phiên trên client được khôi phục sau hydration. Điều này tránh dev overlay `instant-unrendered-segment` khi guard chưa render nội dung; chưa thay đổi rendering của trang tìm kiếm/chi tiết công khai. Khi nối dữ liệu nghiệp vụ thật cần xác thực/phân quyền trước khi đọc/render dữ liệu riêng tư trên server, không chỉ dựa vào chốt giao diện.

## Khu vực quản trị

`/admin/users` và `/admin/moderation` đọc/ghi qua API có phân quyền. Chỉ revision pending có thể nhận quyết định; changes_requested/rejected/approved là lịch sử, chủ nhà phải gửi revision mới để duyệt lại. Hàng đợi tải revisions/media theo lô, vẫn xem được lịch sử nếu asset không còn READY. Một số ghi chú và phần vận hành khác vẫn là preview; xem [giới hạn từng màn](../../docs/admin-preview.md).

## Khu vực cộng tác viên

Mở `/collaborator` để xem công việc, lịch dẫn khách, lịch sử và cài đặt của CTV.
Danh sách và tạo tài khoản tại `/admin/collaborators/directory` dùng API thật; chỉ Admin
được tạo và cấp tài khoản CTV. Không có đăng ký CTV công khai. Các màn phân công,
lịch và báo cáo vẫn dùng trạng thái mẫu khi điều hướng client. Xem [hướng dẫn bản mẫu CTV](../../docs/collaborator-preview.md) để thử các luồng.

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

`RequireSession` là chốt giao diện theo vai trò DB, không phải ranh giới bảo mật cho dữ liệu server. Các endpoint Nest nhạy cảm vẫn phải có guard và kiểm tra quyền sở hữu. Dữ liệu tin đăng riêng tư được tải qua BFF có JWT; backend kiểm tra vai trò và owner. Các vùng nghiệp vụ chưa nối API vẫn dùng preview. Role chọn trên UI không cấp thêm quyền; admin/CTV không được tự đăng ký qua form công khai.

BFF ký HMAC cho X-Dwell-Client-Ip bằng PROXY_SHARED_SECRET dùng chung với API; guard chỉ tin IP có chữ ký hợp lệ từ proxy tin cậy. Quota throttler vẫn ở RAM từng instance, chưa được chia sẻ qua Redis. Không tự tin cậy X-Forwarded-For từ Internet. Cookie host-only giúp phiên Web gắn domain Web; cấu hình API không cần browser CORS để lớp chuyển tiếp server gọi Nest.

## Menu tài khoản và điều hướng

Menu tài khoản mở khi rê chuột trên máy tính; chạm/click hoặc Enter/Space vẫn mở được, Escape/click bên ngoài đóng menu. Đã bỏ trang liệt kê luồng `/explore`, nút Chuyển khu vực thử nghiệm và bộ chọn giả lập trạng thái dữ liệu CTV. Điều hướng nghiệp vụ qua menu/sidebars đúng vai trò được cấp; các dữ liệu nghiệp vụ chưa có API vẫn được ghi rõ là mẫu.

Hàng đợi `/admin/moderation` phân trang/lọc/tìm kiếm/sắp xếp qua API, không giới hạn ở 50 tin đầu. Mặc định ưu tiên pending chờ lâu nhất. Trạng thái bản sửa chờ duyệt tách khỏi trạng thái hiển thị; lý do yêu cầu sửa hiển thị đúng nội dung admin và liên kết đến bước 5.

Vị trí khi đăng tin hiển thị bằng Leaflet/OpenStreetMap và tra địa chỉ bằng Photon qua REST API backend. Dropdown có tìm kiếm hỗ trợ 34 tỉnh/thành và 3.321 phường/xã/đặc khu theo địa chỉ mới (không còn cấp huyện); chỉ chọn trong danh mục. Nhập địa chỉ chi tiết tự tìm ghim sau 700 ms; chọn ghim cập nhật ngược địa chỉ và đơn vị hành chính. Địa chỉ chi tiết và xác nhận vị trí là bắt buộc. Mọi thay đổi địa chỉ/ghim hủy xác nhận cũ; request cũ không được ghi đè lựa chọn mới. Backend kiểm tra ghim bằng bộ ranh giới phường/xã đóng gói offline; xác nhận và gửi tin không phụ thuộc Photon hoặc website dữ liệu hành chính. Photon cấu hình qua `PHOTON_BASE_URL` và chỉ hỗ trợ gợi ý địa chỉ, không cần khóa Mapbox.

Bản xem trước MOV/HEVC tiếp tục chuyển đổi khi chuyển giữa các bước trong form đăng tin. Bước media được giữ mounted và ẩn khi sang bước khác; video đang phát được tạm dừng, worker chuyển đổi vẫn chạy. Đóng/rời trang đăng tin hoặc thay/xóa video sẽ hủy tác vụ xem trước cục bộ; xử lý server sau khi gửi tin vẫn do media worker đảm nhiệm. Kiểm tra bằng `node tests/video-preview-background.browser.mjs` khi Web chạy ở cổng 3001.

Thoát trình đăng tin có thay đổi hiển thị Lưu nháp và thoát / Không lưu và thoát / Ở lại. Không lưu xóa nháp đang mở, không tác động nháp khác. Gửi thành công reset toàn bộ form và xóa nháp tương ứng; tin mới không dùng lại ID/version cũ. Khi đóng tab hoặc reload, trình duyệt chỉ hỗ trợ cảnh báo thoát mặc định, không thể hiển thị ba nút tùy chỉnh. Kiểm tra vòng đời nháp bằng `node tests/listing-draft-lifecycle.browser.mjs` khi Web chạy ở cổng 3001.

Khi chuyển qua lại các bước trong cùng trình đăng tin, form, tệp đang chọn, ảnh đại diện và vị trí đã xác nhận được giữ trong bộ nhớ, không cần bấm Lưu nháp trước mỗi lần chuyển. Quay về bước 1 không tự tra địa chỉ hoặc hủy xác nhận; chỉ sửa địa chỉ/ghim mới cần xác nhận lại. Dấu tích tiến độ thể hiện bước đã đủ thông tin, độc lập với vị trí đang xem và trạng thái lưu nháp. Danh sách bước đã xem được lưu cùng nháp; tệp chưa gửi vẫn cần chọn lại khi tải lại trang. Kiểm thử bằng `node tests/wizard-navigation.browser.mjs` (Web tại cổng 3001, cần ffmpeg để tạo video mẫu; các API được mô phỏng và không gửi tin).

## SEO và tên miền Production

- Tên miền chuẩn: `SITE_URL=https://dwell.vn`. Thương hiệu vẫn là Dwell. Mọi canonical, Open Graph, Twitter và sitemap dùng cùng origin này, không suy ra từ hostname request.
- Trang chủ, danh sách tìm kiếm có kết quả và không có bộ lọc, trang tỉnh/thành `/khu-vuc/[slug]` có tin thật và tin công khai opt in index. Các trang tài khoản, đăng nhập, quản trị và tin không tồn tại giữ `noindex` từ layout gốc. Bộ lọc/sắp xếp có `noindex, follow`; mỗi trang phân trang có canonical riêng và liên kết HTML trước/sau.
- Điều kiện mở index: `NODE_ENV=production`, `VERCEL_ENV` trống hoặc `production`, dữ liệu thật (`RENTALS_DATA_SOURCE` khác `preview`), `SEO_INDEXING_ENABLED` khác `false`. Đặt `SEO_INDEXING_ENABLED=true` ở Vercel Production khi sẵn sàng ra mắt. Bản `.env.example` mặc định khóa ra mắt; biến này không thể mở index cho Preview hoặc fixtures.
- Nếu tự host staging bằng production build, bắt buộc đặt `SEO_INDEXING_ENABLED=false`. Cấu hình header `X-Robots-Tag` được chốt khi build; thay biến môi trường phải build/deploy lại.
- Trang khu vực dùng danh mục tỉnh/thành hữu hạn, SSR danh sách có phân trang và JSON-LD CollectionPage/BreadcrumbList. URL tỉnh/thành không hợp lệ hoặc không có tin trả 404; sitemap trang tĩnh bổ sung các tỉnh/thành có tin trong danh mục khu vực API.
- Các trang riêng tư còn có header `X-Robots-Tag: noindex, nofollow`; `www.dwell.vn` redirect 308 về tên miền chuẩn và giữ đường dẫn/query.
- `/robots.txt` khai báo `/sitemap.xml`. Sitemap index trỏ `/sitemaps/pages.xml` và các shard `/sitemaps/1.xml`, `/sitemaps/2.xml`, ... Mỗi shard gọi đúng một trang REST `/rentals?page=N&limit=50&sort=newest`. Chỉ xuất tin công khai từ API; dùng `updatedAt` thật, không tạo ngày cập nhật giả. API lỗi trả 503 để crawler thử lại, không xuất sitemap trống. Sitemap không hoạt động khi index bị tắt.
- Dữ liệu có cấu trúc gồm Organization/WebSite, SearchResultsPage/ItemList, RealEstateListing/Accommodation và BreadcrumbList. Giá là giá thuê cơ bản theo tháng, không gộp tiền cọc hay phí. Địa chỉ có cấu trúc khớp địa chỉ công khai do chủ tin nhập. Không thêm đánh giá hay xác nhận chưa tồn tại. Schema không bảo đảm Google hiển thị rich result.
- Ảnh chia sẻ mặc định tại `/share-image` (1200×630), dùng font tiếng Việt local. Trang phòng dùng ảnh của tin. Ảnh nội bộ và `*.r2.dev` dùng Next Image với AVIF/WebP. Nếu media dùng domain riêng, đặt `NEXT_PUBLIC_MEDIA_ORIGIN` đúng origin public và deploy lại; host legacy khác vẫn tải trực tiếp.

Kiểm thử SEO trên build thật, với API fixture cục bộ không ghi dữ liệu:

```bash
SEO_INDEXING_ENABLED=true VERCEL_ENV=production RENTALS_DATA_SOURCE=api npm run build --workspace=@dwell/web
npm run test:seo-browser --workspace=@dwell/web
```

Browser test cần Chrome như các browser smoke test khác trong repo. Kiểm tra HTML không cần JavaScript, metadata cuối sau hydration, sitemap nhiều shard/503/404, ảnh chia sẻ PNG, ảnh Next Image và nút xem thêm từ trang 2.

Sau khi deploy Production:

1. Trong Vercel thêm `dwell.vn` và `www.dwell.vn`; cấu hình DNS theo dashboard, chuyển hướng vĩnh viễn `www` về apex và kiểm tra HTTPS.
2. Xác minh Domain Property `dwell.vn` trên Google Search Console bằng TXT; gửi `https://dwell.vn/sitemap.xml`.
3. Dùng URL Inspection kiểm tra HTML trang chủ/phòng có nội dung, canonical đúng và không có `noindex`; thử trang account, bộ lọc, tin không tồn tại và Preview để xác nhận vẫn bị loại khỏi index.
4. Kiểm tra `/share-image`, Google Rich Results Test, Schema Markup Validator và PageSpeed Insights trên di động. Đo Core Web Vitals bằng dữ liệu người dùng thực; không suy ra điểm tốc độ từ build.
5. Theo dõi Pages, Sitemaps, Core Web Vitals và Performance trong Search Console. Ưu tiên tin thật, nội dung riêng và thông tin cập nhật; chỉ tạo landing page địa phương khi có nguồn phòng và nội dung phù hợp.

## Liên hệ hỗ trợ và cập nhật tin nhắn

Thông tin hỗ trợ được quản lý tại `src/config/contact.ts`: `hotrokhachhang.dwell@gmail.com`, `0868379377`. Footer, hộp thoại liên hệ và sidebar người thuê dùng chung cấu hình với liên kết `mailto:`/`tel:`.

Trang chi tiết tin hiển thị `property.addressLine` từ revision đã xuất bản, ghép với phường/xã, quận/huyện cũ (nếu có) và tỉnh/thành. Địa chỉ đầy đủ công khai cho cả khách chưa đăng nhập. Payload danh sách cũng có địa chỉ đường phố đã công khai; số điện thoại chủ tin tiếp tục được che. Không lấy địa chỉ từ bản nháp chưa xuất bản.

Web lấy WebSocket URL cùng ticket qua `/api/auth/websocket-ticket`; mặc định suy ra origin của `API_BASE_URL`. Nếu WebSocket dùng host riêng, đặt `NEXT_PUBLIC_API_WS_URL` đúng host API công khai, hỗ trợ HTTPS/WSS. Kết nối đi thẳng tới Nest `/communications`, không đi qua serverless Web của Vercel. Backend `WEB_ORIGINS` cần có origin website production.

Hội thoại tự nhận sự kiện mới, khôi phục kết nối và đối chiếu REST khi trở lại tab/có mạng. Trong tab đang hiển thị, danh sách đối chiếu mỗi 30 giây khi kết nối tốt hoặc 5 giây khi mất kết nối; lịch sử đang mở đối chiếu trang 50 tin mới nhất mỗi 5 giây. Không tải lại toàn trang hoặc tự tải toàn bộ lịch sử. Tin trùng được loại theo ID; retry giữ cùng `clientMessageId`, giữ bản đang soạn khi gửi lỗi và không xóa nội dung vừa nhập thêm. Tin đến không kéo người đang đọc lịch sử xuống cuối; có nút về tin mới nhất.

Khi chạy Web bằng Docker Compose, cache `.next` nằm trong volume `dwell-web-next`, tách khỏi `.next` trên máy. Có thể chạy build/typecheck local mà không ghi đè cache của dev server trong container. Sau khi thay đổi cấu hình volume, áp dụng bằng `docker compose up -d --no-deps web`.

Trình đăng tin gộp điều kiện thuê vào bước 2, gồm thời hạn thuê/hợp đồng, gia hạn, báo trước khi trả phòng, số người tối đa, hút thuốc, tiếng ồn và quy định khác; không còn mục Khách đến thăm. Bước 5 là liên hệ/xem lại. Bước 6 chỉ có thông báo gửi thành công, thời gian kiểm duyệt dự kiến vài giờ và hai hành động Quay về trang chủ/Đăng tin mới; không có sidebar, bản xem trước hay thao tác công khai tại đây. Nháp cũ được chuyển số bước khi đọc và giữ thông tin đã nhập. Trên điện thoại, cột thông tin bên phải được ẩn ở mọi bước, gồm kết quả gửi tin. Đơn vị phí luôn hiển thị qua ô chọn có mũi tên và dòng giải thích bằng lời; mặc định điện theo kWh, nước theo m³, gửi xe theo xe/tháng.

Màn hình mất mạng dùng chung tự hiện khi trình duyệt báo offline và tự đóng khi
có mạng trở lại. Nút Thử lại kiểm tra kết nối mà không tải lại trang, giữ nguyên
dữ liệu form đang nhập. Chức năng này áp dụng sau khi trang đã được tải.

Tiêu đề khi gửi duyệt bắt buộc theo mẫu `Loại hình - Đặc điểm nổi bật - Khu vực`
(15–100 ký tự). Bước 1 tự điền phần loại hình; đổi loại hình giữ phần nội dung
đã nhập. API kiểm tra lại cấu trúc; bản nháp được phép chưa hoàn chỉnh, tin cũ
không bị tự sửa tiêu đề.

Thẻ tin, tin đã lưu, so sánh và bản xem trước hiển thị địa chỉ công khai đầy đủ.
Trang chi tiết nhúng Google Maps theo tọa độ đã xác nhận, có liên kết mở bản đồ
và chỉ đường. Tin cũ thiếu tọa độ tìm theo địa chỉ và ghi rõ đó là kết quả tìm kiếm.
