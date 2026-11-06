# Test luồng đăng tin với API đã deploy

Mô hình test: Web local → API Vercel → Supabase/Redis/R2; media worker chạy trên máy bạn. Worker phải mở liên tục trong lúc test. Redis online chỉ giữ job, không thay worker.

## 1. Push và chờ deploy

Push vào main chạy Web checks → API checks → migration DB đích → deploy API → deploy Web. Xem [GitHub Actions](https://github.com/nhatbao11/Dwell/actions). Chỉ test bản mới khi workflow của đúng commit thành công.

Workflow API có bước `Apply release migrations`; không cần chạy migration thủ công thêm nếu bước này thành công. Các migration mới tạo module listings, index và cột `thumbnail_key`. Trước khi thử local API mới, DB của local API cũng phải có các migration đó.

Nếu workflow đỏ, mở bước lỗi trước khi bấm chạy lại. Không dùng `prisma migrate reset` hoặc `db push --force-reset` trên Supabase.

## 2. Cấu hình môi trường API trên GitHub

Mở repository → Settings → Secrets and variables → Actions → New repository secret. Workflow dùng tên có tiền tố `API_`, còn file apps/api/.env dùng tên không có tiền tố đó.

| GitHub Actions secret          | Giá trị cần điền                                        |
| ------------------------------ | ------------------------------------------------------- |
| API_MEDIA_ENABLED              | true                                                    |
| API_MEDIA_STORAGE_BUDGET_BYTES | 8000000000                                              |
| API_R2_ACCOUNT_ID              | R2_ACCOUNT_ID từ apps/api/.env                          |
| API_R2_ACCESS_KEY_ID           | R2_ACCESS_KEY_ID từ apps/api/.env                       |
| API_R2_SECRET_ACCESS_KEY       | R2_SECRET_ACCESS_KEY từ apps/api/.env                   |
| API_R2_BUCKET                  | Tên bucket đang dùng, giống R2_BUCKET local             |
| API_R2_PUBLIC_ORIGIN           | Origin HTTPS của bucket, không có dấu / cuối            |
| API_REDIS_URL                  | Redis online mà media worker cũng dùng                  |
| API_PHOTON_BASE_URL (GitHub variable) | Tùy chọn; mặc định https://photon.komoot.io, đổi sang instance riêng khi tăng tải |

DATABASE_URL/JWT/Vercel đã có secret riêng trong workflow; giữ giá trị đang hoạt động. API_DIRECT_URL là tùy chọn cho migration nếu API_DATABASE_URL không phù hợp DDL; nếu dùng Supabase pooler, migration cần kết nối hỗ trợ transaction/session theo cấu hình của dự án. API_DATABASE_CA_CERT dùng CA đã cấu hình để giữ xác minh TLS.

Nếu các biến đã được đặt trực tiếp trong Vercel thì bước configure không tự xóa chúng khi GitHub secret trống. Nên dùng GitHub secrets làm đầu mối vì pipeline đồng bộ biến từ đó. Sau khi thêm/sửa secrets, chạy lại workflow Web CI/CD trên main bằng Run workflow. Chỉ thêm secret không tự redeploy bản đang chạy.

Đăng tin dùng Photon (không cần API key) và bản đồ Leaflet/OpenStreetMap. Địa chỉ chi tiết đồng bộ hai chiều với ghim; tỉnh/phường được đối chiếu theo ranh giới mới. Địa chỉ và xác nhận ghim là bắt buộc. Sửa địa chỉ hoặc ghim sẽ hủy xác nhận trước đó. API kiểm tra ranh giới và địa chỉ trước upload; nếu Photon hoặc nguồn ranh giới lỗi thì chặn xác nhận để thử lại.

Lưu ý mail: workflow hiện có thể tự bật MAIL_ENABLED khi có API_REDIS_URL mà chưa đặt API_MAIL_ENABLED. Nếu chưa cấu hình gửi mail, đặt API_MAIL_ENABLED=false rõ ràng. Media không phụ thuộc SMTP; worker mail là tiến trình riêng.

## 3. Cấu hình bucket R2

Dùng một bucket Standard hiện có. Trong R2 → chọn bucket → Settings:

1. Public access: bật Public Development URL để test, hoặc nối custom domain. Đặt URL đó vào R2_PUBLIC_ORIGIN và API_R2_PUBLIC_ORIGIN.
2. CORS Policy: cho phép PUT từ đúng origin Web đang mở. Nếu chạy `http://localhost:3100`, thêm đúng origin này. Nếu test Web đã deploy, thêm cả origin HTTPS của Web đó.
3. Lifecycle: xóa nguồn dưới staging/v2/ sau một ngày; không đặt xóa tự động cho media/.

Ví dụ CORS cho Web local:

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
    "ExposeHeaders": [
      "ETag",
      "Content-Length",
      "Content-Range",
      "Accept-Ranges"
    ],
    "MaxAgeSeconds": 3600
  }
]
```

r2.dev đủ để kiểm tra upload/flow, chưa đại diện hiệu năng CDN production. Khi dùng custom domain, cấu hình Cache Rule cho /media/* và xác nhận CF-Cache-Status bằng GET lặp lại; không cache /staging/* hoặc API/auth.

## 4. Chạy media worker local

apps/api/.env phải dùng **cùng DATABASE_URL, REDIS_URL và cấu hình R2** với API đã deploy. Worker kết nối bằng DB URL của chính môi trường đang test; không dùng URL DB Docker tạm từ unit test. Đặt MEDIA_ENABLED=true.

Chọn một trong hai cách:

### Cách A: Node và FFmpeg trên máy

Kiểm tra:

```bash
ffmpeg -version
ffprobe -version
```

Nếu thiếu trên Ubuntu:

```bash
sudo apt-get update
sudo apt-get install ffmpeg
```

Từ thư mục gốc Dwell:

```bash
npm ci
npm run worker:media --workspace=@dwell/api
```

Chờ dòng `Dwell media worker ready.` rồi giữ terminal mở. Lệnh này tự generate Prisma/build trước khi chạy; một tiến trình xử lý cả queue ảnh mới và queue video/grant cũ.

### Cách B: Docker có sẵn FFmpeg

Từ thư mục gốc:

```bash
docker build -f apps/api/Dockerfile.media -t dwell-media-worker:dev .
docker run --rm --name dwell-media-worker-dev --env-file apps/api/.env dwell-media-worker:dev
```

Cách Docker này yêu cầu DB/Redis online có thể truy cập từ container. localhost trong container là container, không phải máy host. apps/api/.env theo cú pháp dotenv của Node có thể chứa dấu nháy; Docker --env-file không xử lý giống dotenv. Nếu dùng Docker, chuẩn bị file env riêng đúng cú pháp Docker, giữ ngoài Git và dùng file đó cho --env-file.

Dừng worker cũ trước khi chạy bản mới. Mỗi replica xử lý tối đa hai ảnh và một video; chưa cần tự tăng replica khi test. Tắt máy hoặc đóng terminal sẽ dừng xử lý job mới.

## 5. Chạy Web local gọi API Vercel

Trong apps/web/.env.local:

```dotenv
API_BASE_URL=https://dwell-api-nu.vercel.app/api/v1
RENTALS_DATA_SOURCE=api
```

Dừng/restart Web sau khi sửa env:

```bash
npm run dev:web -- --port 3100
```

Mở http://localhost:3100. Không cần mở API local nếu đang gọi API Vercel. Kiểm tra API tại https://dwell-api-nu.vercel.app/api/v1/health và Swagger https://dwell-api-nu.vercel.app/api/docs.

API_BASE_URL là biến server-only; không đổi thành NEXT_PUBLIC_* và không đặt key R2 trên Web.

## 6. Test theo thứ tự

1. Đăng nhập tài khoản LANDLORD, mở trang tạo tin. Chọn năm ảnh khác nhau đủ năm góc, tối thiểu 1280 × 720, tối đa 10 MB/ảnh; thêm video MP4/MOV HD 720p trở lên dài 30–60 giây, tối đa 150 MB.
2. Chọn file và điền form. MP4/MOV hiện khung video có nút phát; không tự phát. Bấm Play để xem file local, không upload. Với MOV/MP4 HEVC không được trình duyệt giải mã, Web tự báo đang chuẩn bị và tạo bản preview local; chờ xong rồi bấm Play, phải thấy hình chuyển động. Lần đầu cần tải bộ giải mã khoảng 31 MiB; lần sau dùng HTTP cache. Thử cả video dọc HEVC 10-bit từ điện thoại. Thay/xóa video trong lúc chuẩn bị phải hủy tác vụ, không hiện lại video cũ. Mở Network kiểm tra chưa có POST /landlord/media hoặc /landlord/listings khi chọn file/chuyển bước.
3. Bấm Lưu nháp: localStorage có ID nháp riêng theo tài khoản, Network không có POST. Mở Đăng tin mới phải trống. Vào Tin đăng → Nháp trên thiết bị → Mở nháp để khôi phục văn bản và bước; ảnh/video chưa gửi phải chọn lại. Thoát không lưu phải bỏ nội dung và xóa đúng nháp, giữ nháp khác.
4. Điền đủ các bước và bấm Gửi tin ở bước cuối. Web gọi POST /landlord/listings/submissions để kiểm tra vị trí và cấp link theo lô; PUT tối đa ba file đồng thời; POST /landlord/listings/submissions/:requestId/complete trả 202. Trang báo Đã nhận tin, đang xử lý ảnh/video; có thể rời trang. Không còn chờ media READY trên màn hình gửi. Worker tự chuyển sang chờ duyệt sau khi kiểm tra xong, tin chưa công khai.
5. Đăng nhập tài khoản ADMIN đã được cấp quyền, vào /admin/moderation. Kiểm tra snapshot/ảnh/video và duyệt đủ checklist. Không có tài khoản ADMIN thì dùng quy trình admin:bootstrap trong README API; không tự cấp quyền qua SQL tùy tiện.
6. Trở về LANDLORD, mở tin đã duyệt và bấm Công khai. Kiểm tra trang chủ/tìm kiếm/chi tiết ở cửa sổ người thuê hoặc ẩn danh.
7. Kiểm tra ảnh danh sách dùng key .thumb.webp với ảnh mới, gallery dùng ảnh lớn; video không tự phát/tải toàn bộ trước khi bấm xem.
8. Ẩn tin, mở lại URL chi tiết: API phải trả 404. Hiện lại thì xem được nếu còn hạn.
9. Sửa tin → gửi duyệt lại → admin duyệt → áp dụng bản cập nhật: giữ nguyên ngày hết hạn, không trừ thêm lượt trong kỳ đang có hiệu lực.
10. Tắt worker rồi Lưu nháp: vẫn lưu localStorage, không có upload/job nào. Bấm gửi ở bước cuối thì mới upload và chờ worker; bật worker để xử lý tiếp trước khi grant hết hạn.

## 7. Nhận diện lỗi nhanh

| Hiện tượng                         | Kiểm tra                                                                    |
| ---------------------------------- | --------------------------------------------------------------------------- |
| Upload PUT lỗi CORS                | Origin/port Web phải có trong CORS bucket; origin R2 phải thuộc đúng bucket |
| Không cấp được link upload         | MEDIA_ENABLED, credentials R2, quota/budget, Redis producer                 |
| Media ở PENDING lâu                | Worker mới có thực sự chạy, có cùng DB/Redis/R2 không                       |
| Worker không khởi động             | Migration, quyền DB, TLS Redis, FFmpeg/ffprobe, cấu hình R2                 |
| Gửi duyệt báo vị trí chưa cấu hình | Kiểm tra PHOTON_BASE_URL, kết nối Photon/nguồn ranh giới và xác nhận lại ghim ở bước 1                      |
| API báo thiếu thumbnail_key        | Migration chưa chạy vào đúng DB của API                                     |
| Web local vẫn gọi localhost:4000   | API_BASE_URL hoặc chưa restart Next sau khi đổi env                         |
| Lưu nháp được, gửi duyệt lỗi media | Đợi worker hoặc thay file REJECTED; nháp không bỏ qua kiểm tra gửi duyệt    |

Chi tiết kiến trúc: [bài 08](08-landlord-listings.md). Số đo và giới hạn kiểm thử tải: [bài 09](09-listing-performance.md).

### Kiểm thử preview trong Chrome (không ghi DB/R2)

`npm run dev:web` và `npm run build -w @dwell/web` tự tạo tài nguyên WASM/worker từ dependency đã khóa phiên bản; không cần cấu hình env API/R2 mới. Dev server đang mở từ trước cần chạy lại `npm run dev:web` hoặc chạy `node apps/web/scripts/prepare-video-preview.mjs` rồi reload.

Test trình duyệt dùng Chrome đã cài và mock toàn bộ `/api/auth/**`; không dùng tài khoản thật. Đặt `VIDEO_PREVIEW_FIXTURES` tới thư mục có bốn file H.264 `phone.mp4`, H.264 `phone.mov`, HEVC/AAC `hevc-audio.mov` (33 giây, 1280×720), HEVC 10-bit/AAC dọc `phone-hevc10.mov` (30 giây, 720×1280). Có thể tạo bằng ffmpeg, không cần chứa dữ liệu cá nhân.

```bash
VIDEO_PREVIEW_BASE_URL=http://localhost:3001 VIDEO_PREVIEW_FIXTURES=/tmp/dwell-real-preview npm run test:video-browser -w @dwell/web
```

Test xác nhận frame giải mã thực tế, không autoplay, H.264 không tải WASM, HEVC tự chuyển đổi, metadata gốc không bị báo lỗi HD do preview thu nhỏ, không POST, hủy khi xóa file và kích thước player trên màn hình 375 px. Fixtures tổng hợp không thay thế kiểm thử file gốc trên nhiều thiết bị.

## Kiểm tra PostGIS và chạy lại luồng mới

DB được kiểm tra trong phiên này đã có PostGIS 3.3.7 ở schema extensions. Lỗi không tìm thấy địa chỉ là geocoding, không phải lỗi bật extension.

Trong Supabase → SQL Editor, chạy truy vấn chỉ đọc:

```sql
SELECT e.extname,e.extversion,n.nspname AS extension_schema
FROM pg_extension e JOIN pg_namespace n ON n.oid=e.extnamespace
WHERE e.extname='postgis';
SET search_path = dwell, public, extensions;
SELECT PostGIS_Version();
SELECT ST_AsText(ST_SetSRID(ST_MakePoint(106.7,10.8),4326));
```

Nếu truy vấn đầu không có dòng: vào Database → Extensions, tìm postgis và Enable ở schema extensions. Không drop/recreate hoặc chuyển schema của extension đang dùng. Tài liệu chính thức: https://supabase.com/docs/guides/database/extensions/postgis . PostGIS là engine không gian, không phải dữ liệu địa chỉ hoặc bản đồ nền.

Migration mới chỉ thêm hai cột và index, không đổi extension. Đã áp dụng cho DB trong apps/api/.env của phiên này. Với môi trường khác, chạy `npm run db:migrate -w @dwell/api` trước khi khởi động code mới. Restart API và media worker; Docker worker phải rebuild image từ source mới. Web local cần dùng API local mới, không dùng backend deploy cũ chưa có hai endpoint.

1. Giữ API, Web và worker ở ba terminal. Có thể chạy `npm run dev:api`, `npm run worker:media -w @dwell/api`, `npm run dev:web -- --port 3001` từ root; worker host cần ffmpeg/ffprobe.
2. R2 CORS PUT phải có đúng `http://localhost:3001`. API và worker dùng cùng DB/Redis/R2.
3. Ở bước địa điểm, mở Xác nhận vị trí trên bản đồ và chạm vào căn trọ. Chọn năm ảnh/video, Lưu nháp: chưa POST/upload.
4. Bấm gửi bước cuối: kiểm tra hai POST submissions/complete và từng PUT R2. Cần chờ upload; không cần chờ FFmpeg.
5. Khi báo Đã nhận tin, rời trang sang Tin đăng. Thấy Đang xử lý ảnh/video; worker hoàn tất thì Chờ duyệt. Lỗi media hiện lý do, chưa vào queue admin. Tab ẩn không tự hỏi trạng thái.
6. Thử địa chỉ không tìm được và chưa ghim: lỗi trước PUT, quay về bước 1 xác nhận ghim rồi gửi lại. Thử retry lỗi hoàn tất: không tạo hai tin và không PUT lại file đã thành công trong cùng editor.

### Kiểm thử toàn luồng có mạng R2 thật

`apps/api/tests/async-submission-real.mjs` chỉ chạy khi RUN_REAL_MEDIA_FLOW=1, bắt buộc DB/Redis localhost tạm. Nó mở Chrome, dùng form Web, năm JPEG tổng hợp 1920×1080 và video H.264 30 giây, upload R2 thật, chạy worker sharp/ffmpeg thật và ghi số đo vào async-submission-results.json. Auth transport của browser được trỏ sang API tạm để không dùng tài khoản thật; không đo cold start Vercel hay độ trễ Supabase thật. Test chỉ tạo media riêng, không publish và dọn object/bản ghi test khi kết thúc. Có phát sinh thao tác R2 thực; không phải unit test.

```bash
RUN_REAL_MEDIA_FLOW=1 TEST_DATABASE_URL='postgresql://...@127.0.0.1:55439/dwell_async?schema=dwell' TEST_MEDIA_REDIS_URL=redis://127.0.0.1:55440 VIDEO_PREVIEW_FIXTURES=/tmp/dwell-real-preview VIDEO_PREVIEW_BASE_URL=http://localhost:3001 node apps/api/tests/async-submission-real.mjs
```

Chuẩn bị DB tạm bằng đầy đủ migration, video fixture phone.mp4 và ffmpeg/ffprobe trên PATH (hoặc FFMPEG_PATH/FFPROBE_PATH). Không thay TEST_DATABASE_URL bằng DB Supabase chính. Thời gian đo trên máy/mạng test không phải cam kết cho điện thoại hoặc môi trường deploy.
