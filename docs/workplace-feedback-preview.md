# Tìm trọ quanh công ty và phản hồi người dùng

## Mở giao diện

Chạy Web bằng `npm run dev --workspace=@dwell/web`. Mở phiên người thuê mẫu ở màn đăng nhập, sau đó chọn **Gần công ty** hoặc **Phản hồi** trong khu vực tài khoản. Trên điện thoại, mở nút **Khu vực của tôi** để xem điều hướng.

| Giao diện | Đường dẫn |
| --- | --- |
| Tìm trọ quanh công ty | `/account/search` |
| Gửi phản hồi người thuê | `/account/feedback` |
| Phản hồi của tôi | `/account/feedback/mine` |
| Chi tiết phản hồi | `/account/feedback/[id]` |
| Phản hồi chủ nhà | `/landlord/feedback` và các trang `/mine`, `/[id]` |
| Xử lý phản hồi của Admin | `/admin/feedback` |

## Tìm quanh công ty

- Chọn trong sáu địa chỉ mẫu, có tìm tên/địa chỉ không dấu. Bitexco mặc định có tám phòng trong bán kính 5 km. Cần Thơ minh họa trạng thái không có kết quả.
- Bản đồ Leaflet được tải ở trình duyệt. Nền bản đồ Esri cần kết nối mạng; có thông báo và nút thử lại nếu không tải được. Dòng ghi nguồn được giữ trên bản đồ.
- Vòng bán kính, ghim giá, cụm phòng cùng tọa độ, thẻ phòng và danh sách dùng chung kết quả lọc. Có phóng to, thu nhỏ, về công ty, xem toàn bộ bán kính.
- Máy tính hiển thị danh sách cạnh bản đồ; điện thoại chuyển Bản đồ/Danh sách và có thẻ phòng bên dưới bản đồ.
- Lọc giá, loại phòng, diện tích, tiện nghi, quy định sinh hoạt, sức chứa và thông tin chi phí; dữ liệu chưa cập nhật không được coi là đáp ứng. Kiểm tra khoảng tối thiểu/tối đa trước khi áp dụng. Khoảng giá nhanh dùng cận dưới bao gồm, cận trên không bao gồm.
- Khoảng cách là đường chim bay, không phải quãng đường hay thời gian đi làm. Vị trí chỉ minh họa mức phường/quận. Lưu tin và xem chi tiết dùng danh mục phòng chung.

Chưa có tra cứu địa chỉ tự do, định tuyến hoặc GPS. Tọa độ và phép lọc trên bộ mẫu có giới hạn phục vụ thảo luận UI; khi nối dữ liệu thật, geocoding và truy vấn bán kính/phân trang phải qua REST API độc lập, dùng PostgreSQL/PostGIS. Không đặt nghiệp vụ tìm kiếm thật trong Next.js.

## Phản hồi

- Tám nhóm vấn đề; gắn tham chiếu mẫu, mô tả giao dịch ngoài hệ thống, kiểm tra độ dài và xác nhận trước khi gửi. Tệp đính kèm chưa được tải lên; các tệp có sẵn chỉ là thông tin minh họa.
- Phiên người thuê mẫu có 13 phản hồi ở nhiều trạng thái, gồm cả vai trò đi thuê/cho thuê. Tài khoản tự nhập bắt đầu với danh sách riêng rỗng; tham chiếu hội thoại/lịch hẹn mẫu chỉ dùng cho người thuê mẫu.
- Danh sách hỗ trợ tìm kiếm, lọc theo nhóm, vai trò, trạng thái, thời gian và phân trang. Chi tiết chỉ tìm bản ghi thuộc tài khoản hiện tại.
- Người gửi xem trả lời công khai và mốc trạng thái, bổ sung khi được yêu cầu, đánh giá kết quả hoặc mở lại phản hồi đã giải quyết. Phản hồi đóng chỉ đọc.
- Người dùng và Admin dùng chung `FeedbackProvider`: gửi mới, trả lời, thay đổi trạng thái, bổ sung, mở lại và đánh giá phản ánh giữa các màn khi điều hướng trong ứng dụng. Ghi chú nội bộ không được dựng trong màn người gửi.

Đây là dữ liệu mẫu trong bộ nhớ trình duyệt, tải lại trang sẽ khôi phục. Không có API, lưu DB, gửi thông báo hoặc xác thực/phân quyền thật. Khi triển khai Backend phải kiểm tra quyền ở server, tách dữ liệu trao đổi công khai khỏi ghi chú nội bộ và cung cấp endpoints có phân trang. Việc ẩn nội dung trong UI không thay thế kiểm soát truy cập; fixtures hiện được gửi để xem bản mẫu.

## Tổ chức mã

- `features/rentals/workplace`: view, bản đồ, thẻ phòng, hộp lọc và kiểu dữ liệu trình bày. Nguồn mẫu đi qua `features/rentals/data/rentals.server.ts`.
- `features/feedback`: view gửi/danh sách/chi tiết, context dùng chung và đầu mối dữ liệu server.
- `components/ui/WorkspaceUI.tsx`, `workspace.css`: bảng, phân trang, panel, dialog và trường nhập dùng chung; không phụ thuộc feature.
- Chưa thay đổi bản thảo DB.

## Kiểm tra đã thực hiện

- Production build, TypeScript, ESLint và Prettier đều đạt.
- Chrome ở 375, 390, 768, 1024 và 1440 px: không tràn ngang màn tìm quanh công ty; form/danh sách/chi tiết phản hồi kiểm tra thêm ở 375 px.
- Đổi địa chỉ, lọc nhanh/nâng cao, khoảng giá sai, không có kết quả, chuyển bản đồ/danh sách, ghim đơn/cụm, lưu tin và mở chi tiết phòng.
- Chặn request nền bản đồ để xác nhận thông báo lỗi và danh sách vẫn dùng được.
- Gửi mới → Admin thêm ghi chú nội bộ và trả lời/giải quyết → người gửi đánh giá/mở lại. Kiểm tra ghi chú nội bộ không hiển thị trong màn người gửi, bổ sung thông tin và tài khoản tự nhập có danh sách riêng.
- Kiểm tra riêng cận giá, bán kính, trạng thái tin, thiếu tọa độ, giá trị tiện nghi/chi phí chưa biết và khoảng số không hợp lệ trên bộ mẫu.
