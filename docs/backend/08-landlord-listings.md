# Luồng đăng tin chủ trọ và media R2 một bucket

Cập nhật ngày 05/11/2026 theo phương án đã được chủ dự án duyệt: ảnh/video trọ có thể truy cập qua URL trước khi admin duyệt; việc xuất bản tin được quyết định bằng trạng thái trong PostgreSQL/Supabase. Giữ nguyên bố cục và bảy bước của wizard hiện có.

## 1. Những gì thay đổi

- Chỉ cấu hình một bucket public bằng R2_BUCKET. Bỏ R2_PRIVATE_BUCKET và R2_PUBLIC_BUCKET.
- Nguồn upload nằm ở staging/v2/, bản tối ưu nằm ở media/ trong cùng bucket.
- Worker ghi trực tiếp bản tối ưu vào key cuối cùng; admin duyệt và tự động công khai, chủ nhà ẩn/hiện và gia hạn không COPY, PUT hoặc DELETE trên R2.
- Bỏ bước copy private sang public, dọn private sau publish và ký URL GET cho media READY. URL media ổn định từ khi xử lý xong; chỉ URL PUT upload có thời hạn.
- File nguồn được xóa sau khi lưu thành công bản tối ưu và metadata READY. Nếu xóa nguồn lỗi, cleanup thử lại khi grant hết hạn; lifecycle staging là dự phòng. Không xóa bản tối ưu theo trạng thái duyệt tin.
- Ngân sách mới giữ chỗ tối đa 4 MiB ảnh lớn + 256 KiB thumbnail cho mỗi ảnh, hoặc 25 MiB/video, cộng nguồn upload. storedBytes gồm cả ảnh lớn và thumbnail.

## 2. Vai trò của từng thành phần

| Thành phần          | Công việc                                                                                                                 |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Web                 | Hiển thị form, đọc hash, upload thẳng R2 bằng URL ký, theo dõi xử lý và gửi dữ liệu tới REST API                          |
| Nest REST API       | Xác thực JWT/RBAC, kiểm tra owner, cấp upload grant, lưu nháp/snapshot, kiểm duyệt và điều khiển kỳ đăng                  |
| PostgreSQL/Supabase | Nguồn sự thật cho trạng thái media, bản nháp, revision, quyết định duyệt, publication và số lượt                          |
| Redis/BullMQ        | Giữ hàng đợi công việc; không tự nén video hoặc gửi email                                                                 |
| Media worker        | Đọc hàng đợi media, kiểm tra hash/nội dung, dùng sharp cho ảnh và ffmpeg/ffprobe cho video, ghi output lên R2             |
| Mail worker         | Consumer riêng cho email; chạy mail worker không thay cho media worker                                                    |
| R2_BUCKET           | Một bucket public lưu nguồn tạm và bản tối ưu; duyệt tin không di chuyển file                                             |
| Photon              | Chỉ gợi ý tọa độ từ địa chỉ; xác nhận dùng ranh giới hành chính đóng gói cùng API, không bắt số nhà/tên đường khớp Photon |

Redis online không có nghĩa worker đã online. API và worker có thể chạy ở hai nơi nếu dùng cùng DB, REDIS_URL và cấu hình R2. Khi worker chạy local, dừng terminal hoặc tắt máy sẽ ngừng xử lý job mới. R2 chỉ lưu object, không chạy ffmpeg thay worker.

## 3. Luồng từ đầu đến cuối

### 3.1. Chọn ảnh/video

Chủ nhà đăng nhập LANDLORD, mở wizard và chọn file để xem trước trên thiết bị. Chọn ảnh/video, chuyển bước và bấm Lưu nháp không upload hoặc POST dữ liệu lên server. Không tự lưu hoặc tự khôi phục khi mở Đăng tin mới. Nút Lưu nháp hoặc Lưu nháp và thoát lưu nội dung vào localStorage với ID nháp riêng, tách theo tài khoản, kèm bước hiện tại. Nháp được liệt kê trong Tin đăng của bạn và chỉ khôi phục khi chọn Mở nháp. Thoát/chuyển trang có thay đổi hỏi Lưu nháp, Không lưu và thoát hoặc Ở lại; không lưu xóa riêng nháp đang mở. Đóng tab/reload dùng cảnh báo gốc của trình duyệt, không tự ghi nháp. Gửi thành công xóa nháp tương ứng và reset cả sáu bước, media, cover, ID/version và requestId; Đăng tin mới bắt đầu ở bước 1. Trang gửi thành công chỉ hiển thị xác nhận tiếp nhận, thời gian duyệt dự kiến trong vài giờ và hai nút Quay về trang chủ/Đăng tin mới; không thực hiện công khai hoặc yêu cầu thao tác thêm. Thời gian này là dự kiến của giao diện, không phải SLA được thực thi bởi API. Nháp sửa tin server lấy version mới từ API, không dùng version cũ trong localStorage. File/blob không được nhét vào localStorage: tệp chưa tải chỉ tồn tại trong tab; tệp đã tải được lưu bằng tham chiếu asset và khôi phục qua API. Giao diện thông báo rõ giới hạn này; quota/storage lỗi không được báo lưu thành công. Không lưu token/password trong nháp.

### 3.2. Tải nền từ bước 4 và xác nhận gửi ở bước cuối

Chọn file ở bước 3 chưa tự upload. Khi đủ media và đã xác nhận quyền sử dụng, sang bước 4 tự gọi `POST /api/v1/landlord/media`, PUT trực tiếp R2 tối đa hai file đồng thời rồi gọi `POST /api/v1/landlord/media/:id/complete` để dispatch worker. Không tạo listing hoặc gửi duyệt ở thời điểm này. Người dùng điền tiếp trong lúc upload/xử lý; không có bảng hỏi bắt đầu tải. Lưu nháp chờ upload, thử lại file lỗi và lưu tham chiếu asset; đọc lại nháp lấy metadata/URL qua media API có kiểm tra owner, kể cả media chưa được gắn vào listing. Nháp sửa tin ưu tiên media trong snapshot local thay cho media cũ trên server. Nháp không chứa File/blob URL hoặc URL ký upload. File staging chưa xử lý hết hạn sau một giờ và được cleanup; output READY tiếp tục được tái sử dụng. Đóng editor hủy upload chưa xong, worker đã nhận tệp tiếp tục chạy.

Ở bước 5, Web dùng hai API nghiệp vụ:

1. `POST /api/v1/landlord/listings/submissions`: gửi requestId ổn định, toàn bộ form, metadata các file (tên/MIME/size/SHA-256/slot) và tham chiếu READY hoặc staging PENDING/PROCESSING còn hạn thuộc cùng chủ tài khoản. API kiểm tra form, vị trí trước khi cấp link. Một transaction lưu Listing, snapshot ListingRevision `uploading` và đăng ký media theo lô; khóa quota/ngân sách một lần. Retry cùng requestId/nội dung trả đúng lần gửi cũ; key khác nội dung hoặc khác owner bị từ chối. Bản sửa không thay snapshot đã gửi.
2. Browser chỉ PUT các file còn thiếu trực tiếp R2, tối đa ba file cùng lúc, video bắt đầu sớm. Mỗi file là một PUT; nội dung không đi qua API/Vercel. URL khóa MIME/Content-Length, sống năm phút; cấp lại URL khi retry. File đã upload thành công trong editor không bị upload lại khi thử hoàn tất lần nữa.
3. `POST /api/v1/landlord/listings/submissions/:requestId/complete`: server HEAD nguồn theo nhóm tối đa ba để xác nhận size/MIME; không tin riêng lời báo của client. Ghi trạng thái `processing` và ý định dispatch trong DB trước khi enqueue Redis. Trả 202 mà không chờ READY/FFmpeg. Nguồn đang xử lý được gia hạn tới 24 giờ.

Nếu bỏ qua tải trước, với năm ảnh và một video mới: hai POST nghiệp vụ và sáu PUT; chưa tính OPTIONS CORS, xác thực, GET khi mở trang quản lý hoặc retry. Không còn polling media chặn thao tác gửi. Lưu nháp/chọn file vẫn chỉ local; phải giữ tab mở tới khi upload xong và nhận xác nhận. Sau đó có thể rời trang.

Worker chạy hai queue ảnh/video như cũ. Sau mỗi job, coordinator chỉ chuyển đúng snapshot `processing` sang `pending` khi tất cả asset READY có output. Tệp không xử lý được chuyển `media_failed`, chủ nhà thấy lý do; admin không thấy các snapshot đang upload/xử lý/lỗi kỹ thuật. Update có điều kiện chống ghi đè quyết định admin. Cứ 15 giây worker khôi phục các intent đến hạn trong DB nếu enqueue/Redis từng lỗi; `media_check_at` chống một nhóm tin cũ chiếm hết lượt retry. Upload bỏ dở quá một giờ bị đánh dấu lỗi; xử lý quá 24 giờ cần gửi lại. Worker phải chạy để có dispatch phục hồi/finalization.

Chọn ghim trên bản đồ là xác nhận chủ nhà, không phải xác minh thực địa. Tọa độ mặc định không tự lưu; đổi địa chỉ bỏ xác nhận ghim. Web dùng Leaflet/OpenStreetMap: người đăng tự nhập địa chỉ, chọn ghim và bấm xác nhận. Đổi ghim không xóa địa chỉ; sửa địa chỉ giữ ghim để kiểm tra nhưng bỏ xác nhận. Backend bắt buộc tọa độ hợp lệ đã xác nhận, thiếu thì trả LOCATION_REQUIRED trước mọi upload; không gọi Photon khi xác nhận hoặc gửi tin. Ranh giới của 34 tỉnh được đóng gói theo từng tệp nén trong artifact API và cache sau lần đọc đầu, nên bước xác nhận không phụ thuộc website dữ liệu hành chính lúc chạy. Không lấy tâm tỉnh/phường thay vị trí căn trọ. DB vẫn lưu latitude/longitude và geometry PostGIS.

Dashboard chủ nhà chỉ làm mới danh sách mỗi 15 giây khi đang mở trang Tin đăng, có tin processing và tab hiển thị; không hỏi từng media. Các endpoint legacy tạo media/lưu/submit đồng bộ vẫn có cho client cũ, Web mới không dùng chúng trong thao tác gửi.

MOV dùng MIME chuẩn video/quicktime; Web chuẩn hóa cả trường hợp trình duyệt để MIME trống cho file .mov. Khi chọn MP4/MOV, Web giữ File trong tab, tạo URL.createObjectURL(file) và gắn ngay vào trình phát local có controls/playsInline; chỉ phát khi người dùng bấm Play, không cần upload. Không chờ một trình phát ẩn đọc metadata trước: chính trình phát hiển thị nhận loadedmetadata để kiểm tra thời lượng/kích thước. URL tạm được thu hồi khi dọn phiên chỉnh sửa. Nếu trình duyệt báo lỗi hoặc chỉ đọc được âm thanh/thời lượng nhưng videoWidth/videoHeight bằng 0 (HEVC trên Chrome Ubuntu), Web tạo bản preview MP4 H.264/AAC trong Web Worker; trên thiết bị cảm ứng cần bấm nút tạo bản xem trước để tránh tự tải bộ chuyển mã nặng khi chọn file. Có trạng thái chờ/tiến độ; không tự phát khi hoàn thành. Preview cạnh tối đa 640 px/24fps, tối đa 61 giây; file gốc không bị thay; tạo preview không upload. Kiểm tra HD/thời lượng dựa trên metadata file gốc từ ffprobe, không dựa trên preview thu nhỏ. Core FFmpeg đơn luồng 0.12.10 (~31 MiB WASM) phục vụ cùng origin, chỉ tải khi cần và cache theo phiên bản; không yêu cầu SharedArrayBuffer hoặc gọi CDN bên thứ ba. WORKERFS đọc lát File thay vì chép toàn bộ nguồn vào RAM của WASM. Preview đã xong được tái sử dụng theo File trong tab; thay/xóa video, rời trình đăng tin hoặc hết 180 giây thì hủy worker, thu hồi URL tạm. Tệp hỏng hoặc thiết bị thiếu tài nguyên có thông báo rõ, vẫn giữ file gốc. Metadata đọc được vẫn phải đạt thời lượng/HD; worker server kiểm tra lại khi gửi. Worker kiểm tra magic bytes/MIME, codec và kích thước thật; đầu ra luôn MP4 H.264/AAC.

### 3.3. Worker xử lý một lần

Media worker lấy job, đọc nguồn và tính lại hash. Ảnh được decode thật, kiểm tra kích thước, xoay đúng chiều, nén WebP quality 80/cạnh tối đa 1920 và bỏ metadata; output ảnh lớn tối đa 4 MiB. Worker tạo thêm thumbnail WebP cạnh tối đa 640 px/quality 72, tối đa 256 KiB để dùng ở danh sách; chi tiết/gallery vẫn dùng ảnh lớn. Video MP4/MOV H.264/HEVC không giới hạn thời lượng, tối thiểu HD 720p ngang hoặc dọc, đầu vào tối đa 4K được ffprobe kiểm tra rồi ffmpeg chuyển sang H.264/AAC, tối đa HD 720p/30fps, giữ tỷ lệ và không phóng to video và xử lý metadata xoay; output tối đa 25 MiB. Video đọc/ghi qua file tạm bằng stream.

Worker PUT bản tối ưu tới media/{assetId}.webp hoặc media/{assetId}.mp4 trong cùng R2_BUCKET, ghi mediaKey/thumbnailKey/storedBytes/kích thước/thời lượng và trạng thái READY vào DB, rồi DELETE nguồn staging. PUT URL của nguồn không ghi đè được key output. Job nhận lại asset READY không đọc/nén/ghi lại. File không đạt yêu cầu chuyển REJECTED và dọn nguồn. Lỗi hạ tầng có retry; lỗi PUT output giữ nguồn để thử lại, không khai báo READY khi chưa ghi xong output.

Mỗi video hợp lệ trong luồng thành công thông thường có một source PUT, một worker GET, một output PUT và một source DELETE. Mỗi ảnh có thêm một thumbnail PUT; không có COPY khi duyệt/công khai. Retry do sự cố có thể đọc/ghi lại cùng key; đây không phải cam kết exactly-once giữa DB và R2.

### 3.4. Lưu bản nháp

Lưu nháp trên Web chỉ lưu nội dung localStorage, không upload hoặc gọi API ghi DB. Khi xác nhận gửi bước cuối, prepare mới lưu Listing và snapshot đang upload. Server có endpoint lưu nháp cho client legacy; sửa draft không thay snapshot bất biến hoặc nội dung public.

### 3.5. Gửi duyệt

Luồng batch tạo snapshot bất biến ở bước prepare, trạng thái uploading rồi processing. Coordinator xác nhận tất cả media READY mới chuyển pending; vị trí được kiểm tra trước khi tạo snapshot; tải trước media không xác nhận vị trí hoặc gửi duyệt. Chưa trừ lượt. Endpoint submit legacy vẫn kiểm tra READY đồng bộ. Sửa nháp không sửa snapshot đã gửi hoặc nội dung đang công khai. Lưu trữ listing chuyển mọi revision `uploading`, `processing` hoặc `pending` sang `withdrawn` trong cùng transaction để worker và hàng kiểm duyệt không giữ một lần gửi mồ côi.

### 3.6. Admin quyết định

Admin mở /admin/moderation, xem snapshot và media tại URL hiện có, đánh giá sáu nhóm rồi approved, changes_requested hoặc rejected với lý do. Quyết định ghi DB dưới kiểm tra quyền ADMIN hiện tại và revision pending. Khi approved, cùng transaction áp dụng snapshot vào Property/Room và publication ACTIVE: tin công khai ngay, không chờ chủ nhà bấm công khai. Thiếu lượt đăng hoặc media không READY làm toàn bộ quyết định rollback, revision vẫn pending. Không gọi R2, không đổi key file và không tăng version bản nháp chỉ vì admin quyết định. Chủ nhà sửa rồi gửi revision mới khi được yêu cầu.

### 3.7. Công khai tự động và tương thích endpoint cũ

Admin phê duyệt revision mới nhất sẽ áp dụng ngay. Endpoint publish của chủ nhà vẫn hỗ trợ dữ liệu approved cũ và gia hạn; retry trên revision đã công khai không trừ thêm lượt. API kiểm tra owner, media READY có mediaKey và version; transaction kiểm tra lại revision/quyền sở hữu, đồng bộ Property/Room, cập nhật publication và ledger nếu cần. Không gọi R2 ở bước này. API công khai chỉ đọc publication ACTIVE, còn hạn, listing chưa lưu trữ, owner không bị khóa và room AVAILABLE. Trạng thái trình duyệt không quyết định quyền xuất bản.

### 3.8. Đọc, sửa, ẩn/hiện và hết hạn

Người xem lấy listing summary/detail từ REST API rồi browser đọc ảnh/video trực tiếp qua URL R2/CDN. Gallery video dùng controls, preload=none và không autoplay. Sửa tin tạo draft/revision mới; bản đang hiển thị vẫn giữ nội dung cũ đến khi admin duyệt bản sửa. Ẩn/hiện chỉ đổi publication trong DB. Hết expiresAt, API loại tin khỏi kết quả; không cần cron xóa file để tin hết hạn.

## 4. Kỳ hiển thị và lượt đăng

- Phê duyệt lần đầu tự động công khai, bắt đầu kỳ 30 ngày và trừ một lượt. Mặc định ba lượt miễn phí/user; transaction/ledger chống trừ lặp khi retry hoặc publish đồng thời.
- Sửa, gửi duyệt và áp dụng bản sửa trong kỳ hiện tại không trừ lượt, kể cả số dư bằng không. Giữ publication ID, startsAt và expiresAt. Phê duyệt bản sửa chuyển publication sang ACTIVE theo luồng công khai ngay; chủ nhà có thể ẩn lại sau đó.
- Ẩn/hiện không dừng hoặc đặt lại thời hạn. Gia hạn sau hết hạn cần POST /landlord/listings/:id/publish với renew=true để mở kỳ mới và trừ một lượt. Tab cũ gửi cập nhật với renew=false không thể vô tình gia hạn.
- Admin phê duyệt tin chưa có kỳ còn hạn sẽ mở kỳ 30 ngày mới và sử dụng một lượt; hết lượt thì quyết định rollback. Với endpoint publish legacy, nếu kỳ hết hạn trong lúc đợi transaction, cập nhật trả 409 để tải lại/gia hạn, không âm thầm mở kỳ mới. Revision mới bị từ chối không được dùng approval cũ để publish.

## 5. Cấu hình R2 một bucket

Tạo một bucket Standard, jurisdiction mặc định, ví dụ dwell-media-dev. Bật Public Development URL r2.dev để thử hoặc nối custom domain cho môi trường triển khai. R2_PUBLIC_ORIGIN là origin HTTPS của chính bucket này, không dấu / cuối và không phải S3 API endpoint.

Tạo credentials R2 Object Read & Write giới hạn đúng bucket. Điền vào apps/api/.env và môi trường media worker; không đưa secret lên Web:

```dotenv
MEDIA_ENABLED=true
MEDIA_STORAGE_BUDGET_BYTES=8000000000
R2_ACCOUNT_ID=<account-id>
R2_ACCESS_KEY_ID=<access-key-id>
R2_SECRET_ACCESS_KEY=<secret-access-key>
R2_BUCKET=dwell-media-dev
R2_PUBLIC_ORIGIN=https://pub-your-id.r2.dev
WEB_ORIGINS=http://localhost:3100
REDIS_URL=<URL-Redis-dang-dung>
FFMPEG_PATH=ffmpeg
FFPROBE_PATH=ffprobe
# Photon không cần API key; dùng instance riêng khi tăng tải.
PHOTON_BASE_URL=https://photon.komoot.io
```

Nếu đã tạo hai bucket, có thể đặt R2_BUCKET bằng tên bucket public hiện có và giữ origin tương ứng; không cần tạo thêm bucket chỉ để đổi tên. Không tự xóa bucket private hoặc chuyển dữ liệu cũ.

Trong Settings > CORS Policy của bucket, cấu hình browser PUT chỉ từ WEB_ORIGINS và public GET/HEAD:

```json
[
  {
    "AllowedOrigins": ["http://localhost:3100"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["Content-Type", "Cache-Control"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  },
  {
    "AllowedOrigins": ["*"],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["Range"],
    "ExposeHeaders": ["Content-Length", "Content-Range", "Accept-Ranges"],
    "MaxAgeSeconds": 86400
  }
]
```

Thêm lifecycle chỉ cho staging/v2/: xóa nguồn sau một ngày, dọn multipart chưa hoàn thành sau một ngày. Không đặt expiry cho media/. Output có `Cache-Control: public, max-age=86400, s-maxage=604800, immutable`; source PUT dùng no-store. Triển khai thật cần custom domain cho bucket, ví dụ media.example.com. Trong Cloudflare Caching > Cache Rules, chỉ áp dụng cache cho hostname media và đường dẫn `/media/*`; giữ `/staging/*` không cache. Không bật cache toàn bộ API/auth. Xác nhận bằng request GET lặp lại và CF-Cache-Status; r2.dev chỉ dùng phát triển, không cung cấp CDN cache như custom domain. Code không tự cấu hình tài khoản Cloudflare. Xem https://developers.cloudflare.com/r2/buckets/public-buckets/.

Có thể dùng npm run r2:setup --workspace=@dwell/api để xem kế hoạch. Lệnh với -- --apply tạo/cấu hình một bucket, CORS và lifecycle; cần credentials quản lý bucket Admin Read & Write qua R2_SETUP_ACCESS_KEY_ID/R2_SETUP_SECRET_ACCESS_KEY dùng cho lần setup. Public access/domain vẫn bật trên Dashboard. Nếu cấu hình thủ công, bỏ qua --apply và không cần credentials setup. Không đưa credentials setup vào môi trường chạy ứng dụng.

Nguồn cấu hình: [R2 credentials](https://developers.cloudflare.com/r2/api/tokens/), [public buckets](https://developers.cloudflare.com/r2/buckets/public-buckets/), [CORS](https://developers.cloudflare.com/r2/buckets/cors/), [lifecycle](https://developers.cloudflare.com/r2/buckets/object-lifecycles/).

## 6. Chạy và test trực tiếp

Giữ DATABASE_URL/DIRECT_URL trỏ đúng DB phát triển có PostGIS và hai JWT secret đang dùng. Áp dụng các migration còn thiếu bằng npm run db:migrate --workspace=@dwell/api. Bản tối ưu này có migration mới 202611050002_media_thumbnails thêm cột nullable thumbnail_key, cần chạy trước khi deploy API/worker mới; sau đó khởi động lại media worker. Ảnh cũ không có thumbnail tự dùng ảnh lớn, không backfill hoặc tạo thêm phí R2 tự động. Đổi tên field Prisma của media trong lần sửa này tái sử dụng cột public_key/storage_key hiện có, không tự drop cột hoặc chuyển object.

Trong apps/web/.env.local đặt API_BASE_URL=http://127.0.0.1:4000/api/v1 và RENTALS_DATA_SOURCE=api. Khi cần test code local, mở các terminal từ thư mục gốc:

```bash
npm run dev:api
npm run worker:media --workspace=@dwell/api
npm run dev:web -- --port 3100
```

Ba dòng trên chạy ở ba terminal riêng. Nếu test email, mở thêm npm run worker:mail --workspace=@dwell/api. Redis đã online thì giữ URL online giống nhau cho API/worker; không cần dựng thêm Redis local. Worker local cần ffmpeg/ffprobe trên PATH, hoặc dùng apps/api/Dockerfile.media. Web local vẫn gọi API deploy được nếu backend đã deploy code mới và worker dùng cùng DB/Redis/R2.

Kiểm tra API health tại localhost:4000/api/v1/health, Swagger tại /api/docs và dòng Dwell media worker ready. Đăng ký chủ nhà và một tài khoản admin riêng; admin đầu tiên được cấp bằng npm run admin:bootstrap --workspace=@dwell/api -- --email <email-da-dang-ky>, rồi đăng nhập lại.

Test theo thứ tự: điền form, chọn năm góc ảnh khác nhau và video HD 720p trở lên, không giới hạn thời lượng; kiểm tra Network chưa có POST upload/listing khi chọn file hoặc Lưu nháp; nháp chỉ ở localStorage; bấm Gửi tin ở bước cuối để upload, xử lý và gửi duyệt; admin duyệt đủ sáu nhóm; chủ nhà công khai; kiểm tra tin public; sửa/duyệt/áp dụng lại; ẩn/hiện. Quan sát key media không đổi, không có COPY/DELETE output khi duyệt/publish và lượt không giảm khi sửa trong kỳ.

Luồng batch yêu cầu địa chỉ chi tiết do chủ nhà cung cấp, tọa độ và xác nhận ghim trước upload; backend kiểm tra ghim thuộc tỉnh/phường đã chọn bằng ranh giới hành chính mới, không xác minh số nhà/tên đường với Photon. Endpoint `/location` hỗ trợ `forward`, `reverse` và `verify`; `/administrative-units` cung cấp danh mục tỉnh/thành và phường/xã. Sửa địa chỉ chi tiết tự tìm lại ghim gợi ý; chọn ghim chỉ cập nhật tỉnh/phường, không ghi đè địa chỉ chi tiết. Chọn ghim và xác nhận không gọi Photon: reverse chỉ xác định khu vực, trả address rỗng và precision `area`. Verify cũng trả precision `area` để chỉ rõ kiểm tra ranh giới, không chứng thực địa chỉ. Không cần API key. Cache/gộp request và giãn cách 1 giây trong mỗi API process để hạn chế tải lên server Photon demo; triển khai lớn dùng instance riêng.

## 7. Dữ liệu cũ và giới hạn

mediaKey của Prisma dùng cột public_key làm key output chuẩn. legacyStorageKey dùng cột storage_key để giữ metadata của bản private cũ, không ghi hoặc dọn bằng luồng mới. READY cũ đã có public_key có thể tiếp tục đọc nếu R2_BUCKET/origin vẫn là bucket public cũ. READY cũ chỉ có storage_key cần tải lại hoặc một phương án chuyển riêng được duyệt.

Grant mới dùng staging/v2/ để phân biệt nguồn trong bucket hiện tại. Worker, complete và cleanup không tự xử lý/xóa upload dở staging/ của luồng hai bucket. Dừng worker cũ trước khi chuyển cấu hình; dữ liệu cũ cần kiểm kê và kế hoạch riêng trước khi di chuyển/xóa. Ngân sách vẫn tính bảo thủ metadata các bản cũ đã ghi nhận; không tự giải phóng số liệu bằng cách giả định object cũ đã mất.

Vì bucket public, người biết URL có thể truy cập cả media của nháp/tin bị từ chối và nguồn tạm khi còn tồn tại. Đây là yêu cầu đã được chốt cho ảnh/video trọ. Ẩn/hết hạn chặn listing trên API, không thu hồi URL media cũ. Xóa/lưu trữ listing hiện cũng không tự xóa output có thể đang được draft/revision khác tham chiếu. Chưa có GC tự động cho READY không còn dùng; cần retention có đối chiếu refs trước khi bổ sung.

Quota hiện có: 100 grant và 1 GiB nguồn/tài khoản/ngày, ngân sách chung mặc định 8 GB. Khóa owner bảo vệ quota; file trùng trả về trước khóa ngân sách chung. Với grant mới, SUM và INSERT vẫn dưới khóa ngân sách/transaction để tránh các owner đồng thời vượt trần. Ngân sách ứng dụng không phải hard cap thanh toán R2 và không đếm file upload thủ công ngoài ứng dụng. Hạn mức/đơn giá xem [R2 pricing](https://developers.cloudflare.com/r2/pricing/); không cam kết chi phí bằng không.

Nháp, submit, admin, publish là REST API độc lập dùng chung Web/Mobile. Dashboard admin có phân trang server; dashboard chủ nhà phân trang server 20 tin/trang và đọc số đếm đầy đủ từ meta.counts. Lọc pending bao gồm cả tin đã công khai/ẩn có bản sửa đang chờ duyệt. Overview dùng số đếm server thay vì đếm trang đầu. Chat, lượt xem và gói trả phí còn phần preview/chưa nối nghiệp vụ thật. Xem [hiệu năng truy vấn](09-listing-performance.md).

## 8. Tối ưu đọc và cache

- Trang chủ chia các khối thành Suspense độc lập; khối khu vực chậm không giữ danh sách. React cache chia sẻ cùng lần đọc recent/detail trong một lượt server render, không cache quyền giữa người dùng.
- API công khai gộp request danh sách/facets/kiểm tra visibility trùng đang chạy trong cùng instance (single-flight), không giữ kết quả danh sách qua TTL. Vì vậy ẩn tin/khóa owner/phòng không còn AVAILABLE/hết hạn vẫn được đọc từ DB; không dùng Redis làm nguồn quyết định quyền hiển thị.
- Payload revision bất biến của chi tiết cache tối đa 60 giây, tối đa 128 entries; mỗi lượt đọc vẫn kiểm tra visibility trực tiếp hoặc dùng chung truy vấn đang chạy. Bản sửa được duyệt/công khai mới có revision ID khác nên không nhận nội dung cũ. Cache danh sách Promise tối đa 128 keys; lỗi không được cache. Đây là cache từng instance, không phải distributed cache.
- Số đếm khu vực cache 15 giây nên có thể chậm cập nhật trong khoảng đó; không chứa nội dung tin. API/SSR vẫn no-store cho trình duyệt, không có lớp CDN cache JSON làm kéo dài stale listing.
- `/rentals/areas` gom tin theo quận/huyện với dữ liệu cũ và theo phường/xã với địa chỉ hành chính 2 cấp; response vẫn giữ tên trường `district` để tương thích client. Bộ lọc `district` của API chấp nhận tên tỉnh/thành, quận/huyện hoặc phường/xã. Trang chủ dùng tỉnh/thành trong ô tìm chính và dùng facet khu vực cho hàng Tìm nhanh.
- Summary list lấy thumbnail_key cùng SQL hiện có và fallback ảnh lớn cho dữ liệu cũ. Detail trả duration video từ media_assets trong truy vấn payload; không thêm request theo từng ảnh.
- Bộ lọc số phòng ngủ chưa có dữ liệu nghiệp vụ: UI giữ nhóm lọc nhưng vô hiệu lựa chọn cụ thể và báo chưa có dữ liệu; API nhận bedrooms trả 400 UNSUPPORTED_BEDROOM_FILTER thay vì giả vờ không có kết quả. Chưa tự thêm trường mới vào form.
- Cleanup chạy ngay khi worker sẵn sàng, sau đó mỗi 15 phút, mỗi lần tối đa 100 grant, không chạy chồng; lỗi cleanup/worker có log. Khi worker dừng, lifecycle R2 không tự đồng bộ quota DB; cần worker hoạt động để đối soát/xả giữ chỗ.

## 9. Kiểm thử và tài liệu Word

HTTP/PostGIS test dùng DB riêng cho ownership, whitelist DTO, version, snapshot, checklist, publish/retry/concurrency, quota, ẩn/hiện và hết hạn. Test mới xác nhận publish/update/renew không COPY/PUT/DELETE media, lỗi PUT output giữ nguồn để retry, lỗi xóa nguồn được cleanup thử lại, file READY có URL trực tiếp trước duyệt và legacy upload không bị động tới. Storage mock dùng cùng một bucket cho GET/PUT/DELETE và kiểm tra Cache-Control.

Test ảnh decode/nén thật bằng sharp. RUN_MEDIA_VIDEO_TESTS=1 node --test tests/media-video.test.mjs chạy ffmpeg thật cho video ngang/dọc/HEVC/rotation; kiểm tra key output cuối cùng và retry READY không đọc/ghi lại. Storage/network R2 được mock: các test này không chứng minh credentials, CORS, CDN hoặc upload Cloudflare thực tế. Chưa push/deploy. Migration cộng thêm submission_hash/media_check_at và index đã được áp dụng trên DB cấu hình local sau khi kiểm thử bằng DB tạm; không xóa dữ liệu.

Bản Word cùng nội dung: [08-landlord-listings.docx](08-landlord-listings.docx). Sinh lại bằng docs/scripts/build-landlord-docx.py trong môi trường Python có python-docx. Markdown là nguồn nội dung để hai bản không lệch nhau.

### Địa chỉ trên chi tiết công khai

`GET /api/v1/rentals/:id` trả `property.addressLine` từ trường `address` của revision đang công khai, cùng province/district/ward hiện có. Khách chưa đăng nhập cũng xem được địa chỉ này. API danh sách không trả addressLine; số điện thoại chủ tin tiếp tục được che. Mọi kiểm tra publication ACTIVE/còn hạn, chủ tin hoạt động và phòng AVAILABLE vẫn áp dụng trước khi trả dữ liệu. Không cần migration; Web/Mobile dùng shared `RentalListingDetail.property.addressLine` (optional để tương thích dữ liệu/client cũ).
