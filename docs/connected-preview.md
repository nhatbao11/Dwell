# Thao tác bản mẫu từ trang chủ

Không cần nhập URL từng chức năng. Tại đầu trang, bấm **Khu vực** (biểu tượng hai mũi tên trên điện thoại), rồi chọn **Tất cả chức năng**. Trang Khám phá liệt kê các màn của người thuê, chủ nhà, Admin và CTV. Menu này có ở các khu vực để chuyển qua lại trong cùng phiên.

## Người thuê

1. Trang chủ → Khu vực → Tất cả chức năng → Người thuê → Tìm gần công ty.
2. Nếu chưa có phiên, bấm tài khoản mẫu **Người thuê** trên màn đăng nhập. Ứng dụng quay về chức năng vừa chọn.
3. Chọn phòng trên bản đồ/danh sách → Xem chi tiết → Liên hệ chủ nhà.
4. Soạn tin → Gửi tin nhắn minh họa. Trong hội thoại, bấm **Hẹn xem phòng**, chọn thời điểm tương lai và bấm **Gửi đề xuất mẫu**.
5. Bấm **Xem lịch vừa đề xuất**. Lịch nằm ở trạng thái chờ xác nhận, có ghi chú và liên kết trở lại hội thoại/tin đăng. Hội thoại hiển thị thẻ lịch mới. Lịch đề xuất giữ trong sessionStorage theo tài khoản trên tab; chưa gửi tới chủ nhà, chưa tự xác nhận.
6. Trên tin đăng bấm **Báo cáo tin đăng**. Biểu mẫu phản hồi được chọn sẵn nhóm, tiêu đề và tham chiếu phòng khi có Room ID.
7. Gửi phản hồi → Phản hồi của tôi → Chi tiết. Chuyển khu vực sang Admin → Phản hồi người dùng để tra cứu bản ghi vừa gửi. Các cập nhật công khai từ Admin phản ánh khi quay lại màn người thuê trong cùng phiên.

Tìm quanh công ty còn có lối vào từ trang kết quả tìm kiếm, tổng quan tài khoản, menu tài khoản và sidebar. Gửi phản hồi có ở menu tài khoản, sidebar, hội thoại và lịch xem phòng.

## Chủ nhà

Khu vực → Chủ nhà → Đăng tin → điền các bước → xem trước/gửi mẫu → Tin đăng. Sidebar có Tin nhắn, Gói tin đăng, Gửi phản hồi, Cài đặt và Hướng dẫn. Footer công khai dẫn vào các màn đã triển khai thay cho thông báo rỗng. Chuyển sang Admin qua menu Khu vực để xem các màn kiểm duyệt và vận hành.

## Admin và CTV

Menu Khu vực → Quản trị viên hoặc Cộng tác viên. Admin có các mục người dùng, kiểm duyệt, lịch hẹn, dịch vụ, tài chính, thanh toán, hóa đơn, phản hồi và CTV. Chọn CTV để nhận việc/xem lịch/gửi kết quả; chuyển về Admin để kiểm tra công việc và kết quả trên bộ dữ liệu CTV chung.

## Phạm vi logic

Điều hướng dùng Next Link để giữ context khi chuyển màn; các liên kết tìm nhanh và menu mobile không tải lại toàn bộ tài liệu. Menu Khu vực không tự tạo quyền Admin/CTV: đây là các không gian xem mẫu chưa có xác thực nhân sự.

Phản hồi và CTV đã dùng chung trạng thái giữa các màn liên quan. Tin nhắn và đề xuất lịch người thuê được lưu cục bộ theo tài khoản. Những nghiệp vụ còn lại (tin chủ nhà mới gửi so với hàng kiểm duyệt mẫu, thanh toán/kích hoạt gói, đồng bộ tin nhắn và xác nhận lịch giữa hai tài khoản) chưa phải giao dịch xuyên vai trò qua Backend. Chưa có DB, gửi thông báo hoặc giao dịch thật. Không dùng trạng thái mẫu làm chứng cứ đã gửi/đã thanh toán/đã xác nhận.

## Kiểm tra

Chrome tại 1440 và 375 px, bắt đầu từ trang chủ: Khám phá → đăng nhập mẫu → tìm gần công ty → chi tiết phòng → nhắn tin → đề xuất lịch → xem lịch → báo cáo tin → tra cứu ở Admin → CTV → chủ nhà → người thuê. Tất cả bước sau trang chủ đều qua nút/liên kết, không gõ URL. Không có lỗi JavaScript hoặc tràn ngang trong luồng kiểm tra.
