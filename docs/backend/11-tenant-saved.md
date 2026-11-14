# Tin đã lưu của người thuê

Cập nhật ngày 06/11/2026. Module này lưu tin theo tài khoản `TENANT` cho Web và Mobile qua REST API. PostgreSQL là nguồn dữ liệu chính sau khi đăng nhập; Web chỉ giữ cache cục bộ để phản hồi tức thời và hỗ trợ khách chưa đăng nhập.

## Phạm vi

- Lưu và bỏ lưu một tin đang công khai, còn hạn và có phòng `AVAILABLE`.
- Đọc danh sách tin đã lưu bằng payload summary và phân trang 12 mục ở Web. Chế độ bản đồ dùng cùng endpoint với limit=50, tải thêm từng trang khi người dùng yêu cầu; summary có location (latitude/longitude) của revision đang công khai.
- Đồng bộ bookmark giữa các thiết bị đăng nhập cùng tài khoản.
- Nhập bookmark của khách và schema localStorage cũ khi người dùng đăng nhập.

Tin khách lưu phải có UUID listing thật mới được nhập. Tin xem trước dùng ID giả vẫn ở thiết bị và không được gửi tới API. Một mục không hợp lệ không chặn các mục hợp lệ khác đồng bộ.

## Mô hình dữ liệu

`saved_listings` dùng khóa chính ghép `(tenant_id, listing_id)` để thao tác `PUT` idempotent. `saved_at` giữ thời điểm lưu lần đầu. Index `(tenant_id, saved_at DESC, listing_id)` phục vụ danh sách theo thời gian. Xóa user hoặc listing sẽ xóa bookmark tương ứng.

Migration tạo bảng: `202611060001_tenant_saved`. Migration `202611060002_remove_saved_searches` xóa bảng saved-search đã bị loại khỏi phạm vi sản phẩm.

## REST API

Tất cả endpoint dưới `/api/v1/tenant/saved` yêu cầu access JWT và vai trò `TENANT`. Mobile gọi trực tiếp Nest; Web đi qua BFF `/api/auth/access/tenant/saved/*` để dùng cookie HttpOnly.

| Method   | Endpoint                    | Chức năng                              |
| -------- | --------------------------- | -------------------------------------- |
| `GET`    | `/listings?page=1&limit=12` | Danh sách summary của tin còn khả dụng |
| `PUT`    | `/listings/:listingId`      | Lưu idempotent một tin                 |
| `DELETE` | `/listings/:listingId`      | Bỏ lưu idempotent                      |

Response danh sách dùng envelope chung và `meta` gồm `page`, `limit`, `total`, `totalPages`. API lấy user ID từ JWT, không nhận `tenantId` từ client.

## Đồng bộ trên Web

`SavedDataProvider` là nguồn state chung cho bookmark, `/saved`, Tổng quan và badge sidebar.

- Khách dùng khóa `dwell:saved:v2:guest` và phân trang trên dữ liệu cục bộ.
- Người thuê chỉ tải trang đang xem, 12 tin mỗi request. Các trang đã xem được giữ trong cache của phiên.
- Khi đăng nhập, provider nhập bookmark khách hợp lệ rồi tải trang đầu từ API.
- Mutation cập nhật UI trước và được tuần tự hóa theo listing. Nếu API lỗi, provider hoàn tác đúng listing đó.
- Mỗi request danh sách ghi lại phiên bản mutation lúc bắt đầu. Response cũ chỉ merge các listing chưa bị người dùng thay đổi trong lúc chờ, nên không ghi đè thao tác lưu/bỏ lưu mới hơn.
- Contact, gallery và payload riêng tư không được lưu vào localStorage. Địa chỉ đường phố đã công khai được giữ cùng public summary. Snapshot có thể giữ tọa độ công khai hợp lệ thay vì bỏ mất vị trí khi cache dữ liệu.
- Trang Đã lưu luôn hiển thị danh sách; nút “Xem trên bản đồ” mở cửa sổ modal rồi mới tải Leaflet và 50 tin đầu. Các điểm gần nhau được gom theo mức zoom, có bảng thông tin khi chọn điểm; nhóm nhiều vị trí có ô chọn tin và nút phóng to. Bảng tải public detail qua BFF `/api/rentals/:id` chỉ cho tin đang chọn, hiện đầy đủ địa chỉ công khai bằng `fullPublicLocationLabel`. Mọi quyền hiển thị vẫn do REST API `/api/v1/rentals/:id` kiểm tra, không lấy địa chỉ từ snapshot; tin đã ẩn báo lỗi và không giữ địa chỉ cũ. Tin thiếu tọa độ không được gán vị trí giả. Request bản đồ được hủy khi đóng cửa sổ hoặc đổi tài khoản; request detail hủy khi chọn tin khác.

## Trạng thái tin thay đổi

Bản ghi `saved_listings` vẫn tồn tại nếu tin tạm ẩn, hết hạn hoặc phòng không còn trống. Endpoint danh sách chỉ trả các tin hiện còn công khai và `AVAILABLE`. Phiên bản hiện tại chưa có UI riêng cho mục không còn khả dụng nên `meta.total` đếm trên tập tin đang khả dụng.

## Kiểm tra

```bash
npm run typecheck --workspace=@dwell/api
npm test --workspace=@dwell/api
npm run typecheck --workspace=@dwell/web
npm test --workspace=@dwell/web
```

`tenant-saved.test.mjs` kiểm tra scope theo tenant, lưu idempotent, từ chối tin không khả dụng và giữ thứ tự `savedAt`. `auth-proxy.test.mjs` kiểm tra BFF chỉ chuyển tiếp API saved-listing hợp lệ.

Kiểm tra trình duyệt: `node apps/web/tests/saved-map.browser.mjs` (Web local đang chạy). Kiểm tra mở/đóng cửa sổ, địa chỉ đầy đủ, chỉ tải detail của tin đang chọn, tin đã ẩn, phân trang 51 tin, nhóm điểm, thiếu tọa độ, thử lại và kích thước 375/768/1024/1440px.
