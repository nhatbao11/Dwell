# Hội thoại và lịch xem phòng

Nghiệp vụ nằm trong Nest REST API `/api/v1`; Web gọi qua BFF cookie và Mobile dùng bearer token. Thay đổi này không cần migration hay đổi cấu trúc response.

- Mở hội thoại hoặc tạo/xác nhận/đổi lịch yêu cầu tin chưa lưu trữ, publication ACTIVE chưa hết hạn, chủ tin chưa bị khóa và phòng AVAILABLE. Hội thoại CLOSED không nhận tin nhắn hoặc lịch mới. Lịch cũ vẫn có thể bị hủy/từ chối; chủ nhà vẫn có thể hoàn thành buổi đã xác nhận.
- Mã `clientMessageId` được dùng theo người gửi. Retry phải trùng hội thoại và nội dung đã chuẩn hóa; khác dữ liệu trả `409 MESSAGE_ID_CONFLICT`. Transaction và advisory lock bảo đảm request đồng thời chỉ tạo một tin và một sự kiện. Retry không lùi thời gian hội thoại, không đổi mốc đã đọc và không phát sự kiện trùng.
- Chỉ bên nhận đề xuất được xác nhận/từ chối. Không xác nhận đề xuất đã qua giờ (`400 SCHEDULE_IN_PAST`); có thể đề xuất giờ mới. Các cập nhật lịch tiếp tục dùng optimistic version; tranh chấp trả 409.
- WebSocket ticket chỉ dùng lúc kết nối. Trước mỗi lần phát dữ liệu, gateway kiểm tra các phiên nhận theo lô, gồm revokedAt, expiresAt và disabledAt của user. Socket không còn hợp lệ bị ngắt; nếu kiểm tra lỗi thì bỏ phát và giữ kết quả ghi REST đã commit.
- API danh sách dùng cursor. Web duyệt các trang hội thoại/lịch hẹn để phục vụ bộ lọc và số đếm. Chat chỉ tải 50 tin gần nhất; nút **Tải tin nhắn cũ hơn** tải tiếp, loại trùng và giữ vị trí cuộn. Lỗi tải có nút thử lại.
- Trang tin chủ nhà kiểm tra lại mỗi 15 giây khi có revision uploading/processing/pending và tab đang hiển thị, để nhận được kết quả duyệt.

## Kiểm tra

`npm test --workspace=@dwell/api` tự build trước. Cung cấp `TEST_DATABASE_URL` trỏ tới database PostgreSQL/PostGIS riêng đã migrate để chạy thêm `communications-db.test.mjs`; test kiểm tra gửi trùng đồng thời, rò rỉ chéo hội thoại, quyền tham gia, tin không còn hợp lệ, tranh chấp lịch và thu hồi phiên. Không dùng database chứa dữ liệu đang sử dụng.

`npm test --workspace=@dwell/web` có kiểm tra cursor, loại trùng, lỗi trang tiếp theo và cursor lặp. Khi Web chạy ở cổng 3001, chạy `node apps/web/tests/communications.browser.mjs` từ root để kiểm tra cả TENANT/LANDLORD với REST giả lập: phân trang, tải lịch sử theo yêu cầu, giữ vị trí cuộn và ẩn nút hẹn khi tin không còn nhận lịch. Đổi cổng bằng `WEB_TEST_URL`.
