# Lưu tin và tìm kiếm của người thuê

Cập nhật ngày 06/11/2026. Module này cung cấp dữ liệu lưu theo tài khoản `TENANT` cho cả Web và Mobile qua REST API. PostgreSQL là nguồn dữ liệu chính sau khi đăng nhập; Web chỉ giữ bản cục bộ để hỗ trợ khách chưa đăng nhập, phản hồi tức thời và nhập dữ liệu cũ.

## 1. Phạm vi đã triển khai

- Lưu và bỏ lưu một tin đang công khai, còn hạn và có phòng `AVAILABLE`.
- Đọc danh sách tin đã lưu có phân trang, dùng payload summary thay vì detail/gallery.
- Lưu đúng URL bộ lọc tìm kiếm, tiêu đề và nhãn bộ lọc đang hiển thị.
- Xóa tìm kiếm đã lưu và bật/tắt cờ nhận thông báo.
- Đồng bộ tin/tìm kiếm giữa các thiết bị đăng nhập cùng tài khoản.
- Nhập dữ liệu khách và schema localStorage cũ khi người dùng đăng nhập.

Cờ `notificationsEnabled` mới chỉ được lưu. Module gửi email/push khi có tin phù hợp chưa được triển khai.

## 2. Luồng người dùng

```mermaid
flowchart TD
  G[Khách mở tìm kiếm hoặc chi tiết tin] --> A{Đã đăng nhập TENANT?}
  A -- Chưa --> L[Lưu tạm summary hoặc URL vào localStorage]
  L --> I[Đăng nhập]
  I --> M[Nhập các mục hợp lệ vào REST API]
  A -- Rồi --> O[UI cập nhật lạc quan]
  O --> API[Next BFF chuyển Bearer JWT tới Nest]
  API --> V{Tin/tìm kiếm hợp lệ và thuộc tài khoản?}
  V -- Có --> DB[(saved_listings / saved_searches)]
  V -- Không --> R[Hoàn tác UI và báo lỗi]
  DB --> S[GET lại được trên Web hoặc Mobile]
```

Tin khách lưu phải có UUID của listing thật mới được nhập. Tin xem trước dùng ID giả vẫn ở thiết bị và không được gửi tới API. Tin đã ẩn, hết hạn, chủ tin bị khóa hoặc phòng không còn `AVAILABLE` không được thêm vào tài khoản. Một mục cũ không hợp lệ không chặn các mục hợp lệ khác đồng bộ.

## 3. Mô hình dữ liệu

### `saved_listings`

| Cột          | Ý nghĩa                                     |
| ------------ | ------------------------------------------- |
| `tenant_id`  | Tài khoản người thuê; khóa ngoại `users.id` |
| `listing_id` | Tin được lưu; khóa ngoại `listings.id`      |
| `saved_at`   | Thời điểm lưu lần đầu                       |

Khóa chính ghép `(tenant_id, listing_id)` làm thao tác `PUT` idempotent. Xóa user hoặc listing sẽ xóa bản ghi lưu tương ứng. Index `(tenant_id, saved_at DESC, listing_id)` phục vụ danh sách theo thời gian.

### `saved_searches`

| Cột                      | Ý nghĩa                                 |
| ------------------------ | --------------------------------------- |
| `id`                     | UUID của tìm kiếm đã lưu                |
| `tenant_id`              | Chủ sở hữu                              |
| `title`                  | Tên ngắn để hiển thị                    |
| `search_href`            | Đường dẫn nội bộ bắt đầu bằng `/search` |
| `filters`                | Mảng JSON nhãn bộ lọc                   |
| `notifications_enabled`  | Cờ nhận thông báo trong tương lai       |
| `saved_at`, `updated_at` | Mốc tạo/cập nhật                        |

Unique `(tenant_id, search_href)` ngăn lưu trùng đúng cùng URL. URL là dữ liệu Web có thể chạy lại; backend giới hạn đường dẫn nội bộ, độ dài và số nhãn để không nhận URL ngoài hệ thống hoặc payload quá lớn.

Migration: `apps/api/prisma/migrations/202611060001_tenant_saved/migration.sql`.

## 4. REST API

Tất cả endpoint dưới `/api/v1/tenant/saved` yêu cầu access JWT và vai trò `TENANT`. Mobile gọi trực tiếp Nest; Web đi qua BFF `/api/auth/access/tenant/saved/*` để dùng cookie HttpOnly.

| Method   | Endpoint                    | Chức năng                              |
| -------- | --------------------------- | -------------------------------------- |
| `GET`    | `/listings?page=1&limit=20` | Danh sách summary của tin còn khả dụng |
| `PUT`    | `/listings/:listingId`      | Lưu idempotent một tin                 |
| `DELETE` | `/listings/:listingId`      | Bỏ lưu idempotent                      |
| `GET`    | `/searches?page=1&limit=20` | Danh sách tìm kiếm đã lưu              |
| `POST`   | `/searches`                 | Tạo hoặc cập nhật mục có cùng URL      |
| `PATCH`  | `/searches/:id`             | Đổi `notificationsEnabled`             |
| `DELETE` | `/searches/:id`             | Xóa mục thuộc tài khoản hiện tại       |

`limit` từ 1 đến 50. Response danh sách dùng envelope chung và `meta` gồm `page`, `limit`, `total`, `totalPages`. API không nhận `tenantId` từ client; mọi truy vấn và mutation lấy user ID từ JWT để tránh truy cập chéo tài khoản.

Ví dụ lưu tìm kiếm:

```json
{
  "title": "Tìm nhà tại Quận 1",
  "searchHref": "/search?district=Qu%E1%BA%ADn+1&maxPrice=6000000",
  "filters": ["Quận 1", "Đến 6.000.000 đ"]
}
```

## 5. Đồng bộ trên Web

`SavedDataProvider` là nguồn state chung cho nút bookmark, `/saved`, Tổng quan và badge sidebar.

- Khách dùng khóa `dwell:saved:v2:guest`; dữ liệu ở lại thiết bị.
- Người thuê đăng nhập tải tối đa 50 tin và 50 tìm kiếm từ API.
- Khóa `dwell:saved:v2:{userId}` chỉ là cache hiển thị tức thời. Provider không gửi cache này ngược lên API, nên dữ liệu đã xóa trên thiết bị khác không bị tạo lại khi tải trang.
- Khi đăng nhập, provider chỉ nhập dữ liệu ở khóa khách và các bookmark thuộc schema cũ, sau đó thay cache tài khoản bằng server state.
- Các mutation của cùng một tin hoặc cùng một URL tìm kiếm được thực hiện tuần tự. Tin và tìm kiếm khác nhau vẫn đồng bộ độc lập. Cách này giữ đúng thao tác cuối khi người dùng bấm nhanh lưu/bỏ lưu.
- Mutation cập nhật UI trước. Nếu API lỗi, provider chỉ hoàn tác mục liên quan và hiển thị toast; thay đổi thành công của mục khác không bị ghi đè.
- Bộ lọc tìm kiếm đã lưu dùng chung parser và formatter với trang kết quả, gồm khu vực, loại hình, giá, diện tích, nội thất, số phòng ngủ, ngày vào ở và nhiều tiện ích.
- BFF chỉ cho phép đúng các method/path đã liệt kê; validation và quyền sở hữu vẫn nằm trong Nest.
- Tin đã lưu từ API chứa public summary. Mảng `amenities` của summary hợp nhất tiện ích tòa nhà và trang bị trong phòng để card và bảng so sánh dùng cùng một contract. Contact, địa chỉ chi tiết, gallery và payload riêng tư không được lưu vào localStorage.

## 6. Trạng thái tin thay đổi

Bản ghi `saved_listings` vẫn tồn tại nếu tin tạm ẩn, hết hạn hoặc phòng không còn trống. Endpoint danh sách chỉ trả các tin hiện còn công khai và `AVAILABLE`; không tự xóa lựa chọn của người dùng. Phiên bản hiện tại chưa có UI riêng cho mục “không còn khả dụng”, nên `meta.total` và dữ liệu trả về cùng đếm trên tập tin đang khả dụng.

## 7. Triển khai và kiểm tra

Áp dụng migration trước khi deploy API mới:

```bash
npm run db:migrate --workspace=@dwell/api
```

Không dùng `prisma db push` hoặc reset database dùng chung. Sau migration, restart API để Prisma Client và module mới cùng phiên bản schema.

Các kiểm tra liên quan:

```bash
npm run typecheck --workspace=@dwell/api
npm run lint --workspace=@dwell/api
npm test --workspace=@dwell/api

npm run typecheck --workspace=@dwell/web
npm run lint --workspace=@dwell/web
npm test --workspace=@dwell/web
npm run build --workspace=@dwell/web
```

`tenant-saved.test.mjs` kiểm tra scope theo tenant, lưu idempotent, từ chối tin không khả dụng và giữ thứ tự `savedAt` khi ghép summary. `auth-proxy.test.mjs` kiểm tra allowlist BFF không chuyển tiếp endpoint ngoài phạm vi module. `saved-search.test.mjs` kiểm tra toàn bộ nhãn bộ lọc; `amenity-icons.test.mjs` kiểm tra cả mã cũ và nhãn từ API; `saved-mutation-queue.test.mjs` kiểm tra thứ tự mutation nhanh và khả năng tiếp tục sau request lỗi.

## 8. Việc chưa làm

- Gửi email, push hoặc thông báo trong ứng dụng khi có tin mới khớp bộ lọc.
- Màn hình riêng cho tin đã lưu nhưng vừa hết hạn/đã thuê.
- Cursor pagination; API hiện theo chuẩn page/limit đang dùng trong codebase.
- Chuẩn hóa URL để coi hai query khác thứ tự tham số là cùng một tìm kiếm.
- Theo dõi thay đổi giá/phí và tạo cảnh báo thật; các nhãn thay đổi cũ trong fixture không phải dữ liệu backend.
