# Cho thuê mặt bằng

Web: `/landlord/listings/new?kind=commercial`. Tại trang đăng tin có hai lựa chọn:
nhà ở (5 bước hiện tại) và mặt bằng (một form). Khi mở sửa tin, Web chọn đúng form
bằng `draft.type`. Không cần một endpoint hay hệ thống duyệt riêng.

## Contract và nghiệp vụ

- `draft.type = "Mặt bằng"`; loại hình công khai là `COMMERCIAL_SPACE` trong
  `PropertyType` của `@dwell/types`.
- Yêu cầu tiêu đề 15–100 ký tự, mô tả tối thiểu 50 ký tự, diện tích, giá thuê/tháng,
  địa chỉ và tọa độ đã xác nhận, tư cách người đăng, tên và điện thoại liên hệ,
  xác nhận thông tin và quyền sử dụng media. Tiêu đề mặt bằng là văn bản tự do;
  quy tắc tiêu đề ba phần của nhà ở vẫn giữ nguyên.
- Tiền cọc: số tiền cụ thể (có thể bằng 0) hoặc `deposit = ""` cùng
  `depositBasis = "Thỏa thuận"`. Thời hạn thuê tối thiểu có thể bỏ trống; API công
  khai trả `minimumLeaseMonths: null` thay vì tạo một thời hạn mặc định.
- Phòng ngủ, số người ở, bếp, giờ giấc sinh hoạt và các trường riêng của nhà ở có
  thể bỏ khỏi request mặt bằng. API loại các thông tin này khỏi dữ liệu mặt bằng
  lưu trữ, đồng thời hydrate chuỗi rỗng trong response quản lý để tương thích form.
- Tối thiểu `photo-0`, `photo-1`, `photo-2`; ảnh bìa phải là một `photo-N` có thật.
  Có thể gửi thêm `photo-3`, `photo-4`, các slot bổ sung theo contract media hiện có
  và video tùy chọn. Web bản đầu giới hạn 5 ảnh. Ảnh phải khác nhau; kiểm tra
  ownership, fingerprint và tình trạng xử lý dùng chung pipeline hiện tại.
- Tọa độ vẫn được xác thực theo địa giới và ghi PostGIS. Mọi quyền truy cập và
  kiểm tra chủ sở hữu tiếp tục thực thi trong Backend.

## REST API dùng chung Web/Mobile

Các endpoint dưới `/api/v1` giữ nguyên JWT, envelope và phân trang hiện có:

| Endpoint | Công dụng |
| --- | --- |
| `POST /landlord/listings` | Lưu nháp mặt bằng, có thể chưa hoàn chỉnh |
| `PATCH /landlord/listings/:id` | Sửa nháp theo version |
| `POST /landlord/listings/submissions` | Kiểm tra nội dung/vị trí, chuẩn bị upload theo requestId chống trùng |
| `POST /landlord/listings/submissions/:id/complete` | Xác nhận upload, chuyển xử lý media/chờ duyệt |
| `POST /landlord/listings/:id/submit` | Gửi duyệt bằng media đã xử lý qua flow hiện có |
| `POST /admin/listings/:id/decision` | Phê duyệt và công khai trong transaction hiện có |
| `GET /rentals?propertyType=COMMERCIAL_SPACE` | Danh sách mặt bằng có phân trang |
| `GET /rentals/:id` | Chi tiết tin công khai |

Swagger mô tả các trường có thể bỏ qua với mặt bằng. Mobile có thể dùng cùng
contract ngay; giao diện Mobile riêng chưa được triển khai trong thay đổi này.

Nháp có ảnh/video mới chỉ lưu nội dung và media đã có trên server. Web giữ tệp mới
trên thiết bị đến lúc gửi duyệt và thông báo rõ khi lưu nháp. Khi gửi lỗi, retry dùng
lại requestId và các tệp upload thành công theo `SubmissionUploader`.

## Migration và hiển thị

Migration `202611160001_commercial_rentals` cho phép `rooms.max_tenants` là NULL.
Chạy migration trước khi đưa API mới lên môi trường đích. Không đổi dữ liệu nhà ở
hiện có; mặt bằng được xuất bản dùng NULL thay vì giả định một số người ở.

Public API trả `maxTenants: null` cho mặt bằng. Shared types, snapshot tin đã lưu,
thẻ tin, so sánh và trang chi tiết đã hỗ trợ giá trị này. Mặt bằng không hiển thị
phòng ngủ, số người ở, nội thất sinh hoạt; schema dùng `Place` thay vì
`Accommodation`. Bộ lọc phòng ngủ không nhận nhầm mặt bằng là căn một phòng ngủ.

Kiểm duyệt mặt bằng vẫn có 6 nhóm hiện có; giao diện ghi rõ tối thiểu 3 ảnh và
video tùy chọn. Tin chỉ hiển thị công khai sau khi media hợp lệ và admin phê duyệt.

## Kiểm tra

- `commercial-listings.test.mjs`: request rút gọn, validation, media, public type.
- `commercial-flow-db.test.mjs`: API với DB riêng, lưu nháp → gửi 3 ảnh → hoàn tất
  → duyệt → xuất bản/tìm kiếm; kiểm tra quyền và retry không trùng.
- `commercial.browser.mjs`: form một bước, responsive, validation, lưu nháp và gửi.

Không chạy kiểm thử DB trên Production. `TEST_DATABASE_URL` phải trỏ DB local riêng
đã migrate. Chưa có deployment Production trong thay đổi này.
