# Luồng đăng tin chủ trọ và media R2 một bucket

Cập nhật ngày 05/11/2026 theo phương án đã được chủ dự án duyệt: ảnh/video trọ có thể truy cập qua URL trước khi admin duyệt; việc xuất bản tin được quyết định bằng trạng thái trong PostgreSQL/Supabase. Giữ nguyên bố cục và bảy bước của wizard hiện có.

## 1. Những gì thay đổi

- Chỉ cấu hình một bucket public bằng R2_BUCKET. Bỏ R2_PRIVATE_BUCKET và R2_PUBLIC_BUCKET.
- Nguồn upload nằm ở staging/v2/, bản tối ưu nằm ở media/ trong cùng bucket.
- Worker ghi trực tiếp bản tối ưu vào key cuối cùng; admin duyệt, chủ nhà công khai, ẩn/hiện và gia hạn không COPY, PUT hoặc DELETE trên R2.
- Bỏ bước copy private sang public, dọn private sau publish và ký URL GET cho media READY. URL media ổn định từ khi xử lý xong; chỉ URL PUT upload có thời hạn.
- File nguồn được xóa sau khi lưu thành công bản tối ưu và metadata READY. Nếu xóa nguồn lỗi, cleanup thử lại khi grant hết hạn; lifecycle staging là dự phòng. Không xóa bản tối ưu theo trạng thái duyệt tin.
- Ngân sách mới giữ chỗ tối đa 4 MiB ảnh lớn + 256 KiB thumbnail cho mỗi ảnh, hoặc 25 MiB/video, cộng nguồn upload. storedBytes gồm cả ảnh lớn và thumbnail.

## 2. Vai trò của từng thành phần

| Thành phần          | Công việc                                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------------------------- |
| Web                 | Hiển thị form, đọc hash, upload thẳng R2 bằng URL ký, theo dõi xử lý và gửi dữ liệu tới REST API              |
| Nest REST API       | Xác thực JWT/RBAC, kiểm tra owner, cấp upload grant, lưu nháp/snapshot, kiểm duyệt và điều khiển kỳ đăng      |
| PostgreSQL/Supabase | Nguồn sự thật cho trạng thái media, bản nháp, revision, quyết định duyệt, publication và số lượt              |
| Redis/BullMQ        | Giữ hàng đợi công việc; không tự nén video hoặc gửi email                                                     |
| Media worker        | Đọc hàng đợi media, kiểm tra hash/nội dung, dùng sharp cho ảnh và ffmpeg/ffprobe cho video, ghi output lên R2 |
| Mail worker         | Consumer riêng cho email; chạy mail worker không thay cho media worker                                        |
| R2_BUCKET           | Một bucket public lưu nguồn tạm và bản tối ưu; duyệt tin không di chuyển file                                 |
| Mapbox              | Geocoding địa chỉ thành tọa độ khi gửi duyệt, phục vụ PostGIS/tìm theo bán kính; phần này giữ nguyên          |

Redis online không có nghĩa worker đã online. API và worker có thể chạy ở hai nơi nếu dùng cùng DB, REDIS_URL và cấu hình R2. Khi worker chạy local, dừng terminal hoặc tắt máy sẽ ngừng xử lý job mới. R2 chỉ lưu object, không chạy ffmpeg thay worker.

## 3. Luồng từ đầu đến cuối

### 3.1. Chọn ảnh/video

Chủ nhà đăng nhập LANDLORD, mở wizard và chọn file để xem trước trên thiết bị. Chọn ảnh/video, chuyển bước và bấm Lưu nháp không upload hoặc POST dữ liệu lên server. Nội dung form tự lưu vào localStorage sau một giây ngừng nhập; nút Lưu nháp lưu ngay trên thiết bị. Khóa nháp tách theo tài khoản và ID tin. File/blob không được nhét vào localStorage: ảnh/video chưa gửi chỉ tồn tại trong tab, cần chọn lại sau reload/đóng tab. Giao diện thông báo rõ giới hạn này; quota/storage lỗi không được báo lưu thành công. Không lưu token/password trong nháp.

### 3.2. Chỉ upload và ghi server khi xác nhận gửi ở bước cuối

Chỉ sau khi bấm Gửi tin ở bước cuối, Web gọi POST /api/v1/landlord/media với tên, MIME, kích thước và hash. API kiểm tra owner, giới hạn ảnh 10 MB/video 150 MB, quota ngày và ngân sách chung. Nếu tài khoản đã có cùng file đang xử lý hoặc READY trong luồng hiện tại, tái sử dụng asset thay vì upload lại; không tự dedup giữa tài khoản.

Với file mới, API tạo media_assets PENDING, stagingKey ảnh mới dạng staging/v2/images/{ownerId}/{randomId}; video và grant cũ vẫn ở staging/v2/{ownerId}/{randomId}, grant sống một giờ và URL PUT sống năm phút. Ký URL là thao tác local của SDK, không gọi R2. URL ký khóa MIME/kích thước; browser upload trực tiếp vào R2, tối đa hai file đồng thời. File không đi qua API/Vercel.

Upload xong, Web gọi POST /landlord/media/:id/complete. API kiểm tra owner/thời hạn và enqueue job theo asset ID vào Redis. Producer có timeout; worker chưa chạy thì API không tự xử lý ảnh/video thay worker. Ảnh mới vào dwell-media-images (hai job đồng thời); video và grant cũ vào dwell-media-validation (một job đồng thời). Đường dẫn staging quyết định queue ổn định, tránh chuyển cùng grant cũ sang hai queue. Một tiến trình worker chạy cả hai consumer; khi tăng số replica, mỗi replica thêm tối đa hai job ảnh và một job video. Giữ số replica phù hợp CPU/RAM và ngân sách.

Upload xong một file nhường slot cho file tiếp theo, không đợi READY; tối đa hai upload cùng lúc. Web theo dõi trạng thái theo lô tối đa 10 file/request, giãn nhịp 1,5–7,5 giây, tối đa năm phút và hủy chờ khi rời editor. Chờ tất cả READY rồi mới tạo/cập nhật listing trên server và POST submit để gửi duyệt. Backend vẫn kiểm tra owner/READY/ảnh trùng trước geocoding và trong transaction. Các REST endpoint lưu nháp server vẫn tồn tại cho client khác; nút Lưu nháp của Web chỉ dùng localStorage.

Nếu submit thất bại sau khi listing đã tạo (ví dụ Mapbox lỗi), Web giữ ID/version server trong bộ nhớ và nháp local để lần thử lại cập nhật đúng tin, không chủ động tạo thêm tin mới. Khi thành công xóa nháp local. Worker chưa chạy thì bước gửi chờ xử lý; Lưu nháp local vẫn dùng được. Giữ tab mở khi gửi để tránh mất file đang chọn.

MOV dùng MIME chuẩn video/quicktime; Web chuẩn hóa cả trường hợp trình duyệt để MIME trống cho file .mov. Khi chọn MP4/MOV, Web giữ File trong tab, tạo URL.createObjectURL(file) và gắn ngay vào trình phát local có controls/playsInline; chỉ phát khi người dùng bấm Play, không cần upload. Không chờ một trình phát ẩn đọc metadata trước: chính trình phát hiển thị nhận loadedmetadata để kiểm tra thời lượng/kích thước. URL tạm được thu hồi khi dọn phiên chỉnh sửa. Nếu chưa đọc được metadata vẫn hiện nút phát; lỗi đọc thông tin không đồng nghĩa lỗi phát. Lỗi phát thật được thông báo cạnh trình phát. Metadata đọc được vẫn phải đạt thời lượng/HD; thiếu metadata thì worker kiểm tra khi gửi. Worker kiểm tra magic bytes/MIME, codec và kích thước thật; đầu ra luôn MP4 H.264/AAC.

### 3.3. Worker xử lý một lần

Media worker lấy job, đọc nguồn và tính lại hash. Ảnh được decode thật, kiểm tra kích thước, xoay đúng chiều, nén WebP quality 80/cạnh tối đa 1920 và bỏ metadata; output ảnh lớn tối đa 4 MiB. Worker tạo thêm thumbnail WebP cạnh tối đa 640 px/quality 72, tối đa 256 KiB để dùng ở danh sách; chi tiết/gallery vẫn dùng ảnh lớn. Video MP4/MOV H.264/HEVC 30–60 giây, tối thiểu HD 720p ngang hoặc dọc, đầu vào tối đa 4K được ffprobe kiểm tra rồi ffmpeg chuyển sang H.264/AAC, tối đa HD 720p/30fps, giữ tỷ lệ và không phóng to video và xử lý metadata xoay; output tối đa 25 MiB. Video đọc/ghi qua file tạm bằng stream.

Worker PUT bản tối ưu tới media/{assetId}.webp hoặc media/{assetId}.mp4 trong cùng R2_BUCKET, ghi mediaKey/thumbnailKey/storedBytes/kích thước/thời lượng và trạng thái READY vào DB, rồi DELETE nguồn staging. PUT URL của nguồn không ghi đè được key output. Job nhận lại asset READY không đọc/nén/ghi lại. File không đạt yêu cầu chuyển REJECTED và dọn nguồn. Lỗi hạ tầng có retry; lỗi PUT output giữ nguồn để thử lại, không khai báo READY khi chưa ghi xong output.

Mỗi video hợp lệ trong luồng thành công thông thường có một source PUT, một worker GET, một output PUT và một source DELETE. Mỗi ảnh có thêm một thumbnail PUT; không có COPY khi duyệt/công khai. Retry do sự cố có thể đọc/ghi lại cùng key; đây không phải cam kết exactly-once giữa DB và R2.

### 3.4. Lưu bản nháp

Web poll trạng thái từ DB qua API, tăng dần khoảng chờ đến năm giây; không poll R2 HEAD/LIST. Khi các file đã chọn READY, Web gửi draft, media refs và ảnh bìa tới API tạo/cập nhật listing. Backend kiểm tra owner và version để tránh hai tab ghi đè nhau. Nháp được phép thiếu trường; reload đọc lại dữ liệu/media từ API.

### 3.5. Gửi duyệt

Backend kiểm tra đủ dữ liệu bắt buộc, năm góc ảnh khác nhau và video READY. Mapbox xác định tọa độ từ địa chỉ. API tạo revision snapshot bất biến có status pending, tăng version bản nháp; chưa trừ lượt. Sửa nháp không sửa snapshot đã gửi hoặc nội dung đang công khai.

### 3.6. Admin quyết định

Admin mở /admin/moderation, xem snapshot và media tại URL hiện có, đánh giá sáu nhóm rồi approved, changes_requested hoặc rejected với lý do. Quyết định ghi DB dưới kiểm tra quyền ADMIN hiện tại và revision pending. Không gọi R2, không đổi key file và không tăng version bản nháp chỉ vì admin quyết định. Chủ nhà sửa rồi gửi revision mới khi được yêu cầu.

### 3.7. Chủ nhà công khai hoặc áp dụng bản sửa

Chỉ revision gửi duyệt mới nhất đã approved mới được áp dụng. API kiểm tra owner, media READY có mediaKey và version; transaction kiểm tra lại revision/quyền sở hữu, đồng bộ Property/Room, cập nhật publication và ledger nếu cần. Không gọi R2 ở bước này. API công khai chỉ đọc publication ACTIVE, còn hạn, listing chưa lưu trữ, owner không bị khóa và room AVAILABLE. Trạng thái trình duyệt không quyết định quyền xuất bản.

### 3.8. Đọc, sửa, ẩn/hiện và hết hạn

Người xem lấy listing summary/detail từ REST API rồi browser đọc ảnh/video trực tiếp qua URL R2/CDN. Gallery video dùng controls, preload=none và không autoplay. Sửa tin tạo draft/revision mới; bản đang hiển thị vẫn giữ nội dung cũ đến khi chủ nhà áp dụng bản được duyệt. Ẩn/hiện chỉ đổi publication trong DB. Hết expiresAt, API loại tin khỏi kết quả; không cần cron xóa file để tin hết hạn.

## 4. Kỳ hiển thị và lượt đăng

- Lần công khai đầu tiên bắt đầu kỳ 30 ngày và trừ một lượt. Mặc định ba lượt miễn phí/user; transaction/ledger chống trừ lặp khi retry hoặc publish đồng thời.
- Sửa, gửi duyệt và áp dụng bản sửa trong kỳ hiện tại không trừ lượt, kể cả số dư bằng không. Giữ publication ID, startsAt, expiresAt và ACTIVE/PAUSED; tin đang ẩn không tự hiện lại.
- Ẩn/hiện không dừng hoặc đặt lại thời hạn. Gia hạn sau hết hạn cần POST /landlord/listings/:id/publish với renew=true để mở kỳ mới và trừ một lượt. Tab cũ gửi cập nhật với renew=false không thể vô tình gia hạn.
- Nếu kỳ hết hạn trong lúc đợi transaction, cập nhật trả 409 để tải lại/gia hạn, không âm thầm mở kỳ mới. Revision mới bị từ chối không được dùng approval cũ để publish.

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
MAPBOX_GEOCODING_TOKEN=<geocoding-token>
MAPBOX_PERMANENT_GEOCODING=true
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

Test theo thứ tự: điền form, chọn năm góc ảnh khác nhau và video HD 720p trở lên dài 30–60 giây; kiểm tra Network chưa có POST upload/listing khi chọn file hoặc Lưu nháp; nháp chỉ ở localStorage; bấm Gửi tin ở bước cuối để upload, xử lý và gửi duyệt; admin duyệt đủ sáu nhóm; chủ nhà công khai; kiểm tra tin public; sửa/duyệt/áp dụng lại; ẩn/hiện. Quan sát key media không đổi, không có COPY/DELETE output khi duyệt/publish và lượt không giảm khi sửa trong kỳ.

Mapbox là provider geocoding hiện tại. submit kiểm tra sơ bộ pending/media READY/ảnh trùng trước khi gọi dịch vụ, rồi kiểm tra lại dưới khóa transaction; không giữ khóa DB trong lúc chờ Mapbox. Cần tài khoản/token được dùng kết quả Permanent để lưu tọa độ. Chưa cấu hình thì vẫn lưu nháp/upload nhưng gửi duyệt báo chưa cấu hình vị trí. Xem [Mapbox Geocoding](https://docs.mapbox.com/api/search/geocoding/).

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
- Summary list lấy thumbnail_key cùng SQL hiện có và fallback ảnh lớn cho dữ liệu cũ. Detail trả duration video từ media_assets trong truy vấn payload; không thêm request theo từng ảnh.
- Bộ lọc số phòng ngủ chưa có dữ liệu nghiệp vụ: UI giữ nhóm lọc nhưng vô hiệu lựa chọn cụ thể và báo chưa có dữ liệu; API nhận bedrooms trả 400 UNSUPPORTED_BEDROOM_FILTER thay vì giả vờ không có kết quả. Chưa tự thêm trường mới vào form.
- Cleanup chạy ngay khi worker sẵn sàng, sau đó mỗi 15 phút, mỗi lần tối đa 100 grant, không chạy chồng; lỗi cleanup/worker có log. Khi worker dừng, lifecycle R2 không tự đồng bộ quota DB; cần worker hoạt động để đối soát/xả giữ chỗ.

## 9. Kiểm thử và tài liệu Word

HTTP/PostGIS test dùng DB riêng cho ownership, whitelist DTO, version, snapshot, checklist, publish/retry/concurrency, quota, ẩn/hiện và hết hạn. Test mới xác nhận publish/update/renew không COPY/PUT/DELETE media, lỗi PUT output giữ nguồn để retry, lỗi xóa nguồn được cleanup thử lại, file READY có URL trực tiếp trước duyệt và legacy upload không bị động tới. Storage mock dùng cùng một bucket cho GET/PUT/DELETE và kiểm tra Cache-Control.

Test ảnh decode/nén thật bằng sharp. RUN_MEDIA_VIDEO_TESTS=1 node --test tests/media-video.test.mjs chạy ffmpeg thật cho video ngang/dọc/HEVC/rotation; kiểm tra key output cuối cùng và retry READY không đọc/ghi lại. Storage/network R2 được mock: các test này không chứng minh credentials, CORS, CDN hoặc upload Cloudflare thực tế. Chưa deploy hoặc tự migrate DB chính từ lần sửa này.

Bản Word cùng nội dung: [08-landlord-listings.docx](08-landlord-listings.docx). Sinh lại bằng docs/scripts/build-landlord-docx.py trong môi trường Python có python-docx. Markdown là nguồn nội dung để hai bản không lệch nhau.
