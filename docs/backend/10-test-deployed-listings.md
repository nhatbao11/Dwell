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
| API_MAPBOX_GEOCODING_TOKEN     | Token dùng geocoding và được phép lưu kết quả Permanent |
| API_MAPBOX_PERMANENT_GEOCODING | true, sau khi tài khoản đã có quyền dùng Permanent      |

DATABASE_URL/JWT/Vercel đã có secret riêng trong workflow; giữ giá trị đang hoạt động. API_DIRECT_URL là tùy chọn cho migration nếu API_DATABASE_URL không phù hợp DDL; nếu dùng Supabase pooler, migration cần kết nối hỗ trợ transaction/session theo cấu hình của dự án. API_DATABASE_CA_CERT dùng CA đã cấu hình để giữ xác minh TLS.

Nếu các biến đã được đặt trực tiếp trong Vercel thì bước configure không tự xóa chúng khi GitHub secret trống. Nên dùng GitHub secrets làm đầu mối vì pipeline đồng bộ biến từ đó. Sau khi thêm/sửa secrets, chạy lại workflow Web CI/CD trên main bằng Run workflow. Chỉ thêm secret không tự redeploy bản đang chạy.

Chưa có Mapbox thì vẫn lưu nháp local được; upload chỉ bắt đầu ở bước gửi cuối và bước Gửi duyệt sẽ báo chưa cấu hình vị trí. Không bật Permanent chỉ để vượt kiểm tra khi tài khoản chưa được phép lưu kết quả.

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
2. Chọn file và điền form. MP4/MOV hiện khung video có nút phát; không tự phát. Bấm Play để xem file local, không upload. Nếu trình duyệt không phát được, thông báo lỗi xuất hiện cạnh trình phát. Mở Network kiểm tra chưa có POST /landlord/media hoặc /landlord/listings khi chọn file/chuyển bước.
3. Bấm Lưu nháp: kiểm tra localStorage có nội dung theo tài khoản/tin và Network không có POST. Reload phục hồi văn bản; ảnh/video chưa gửi phải chọn lại.
4. Điền đủ các bước và bấm Gửi tin ở bước cuối. Lúc này Web mới upload, chờ media READY và tạo/cập nhật listing server; API kiểm tra lại và lấy tọa độ từ Mapbox. Thành công thì tin chuyển sang chờ duyệt, chưa có trong tìm kiếm công khai.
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
| Gửi duyệt báo vị trí chưa cấu hình | Mapbox token, quyền Permanent và địa chỉ cụ thể                             |
| API báo thiếu thumbnail_key        | Migration chưa chạy vào đúng DB của API                                     |
| Web local vẫn gọi localhost:4000   | API_BASE_URL hoặc chưa restart Next sau khi đổi env                         |
| Lưu nháp được, gửi duyệt lỗi media | Đợi worker hoặc thay file REJECTED; nháp không bỏ qua kiểm tra gửi duyệt    |

Chi tiết kiến trúc: [bài 08](08-landlord-listings.md). Số đo và giới hạn kiểm thử tải: [bài 09](09-listing-performance.md).
