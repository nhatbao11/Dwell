# Giao diện Admin

Các trang dưới `/admin` dựng theo bộ ảnh quản lý người dùng và kiểm duyệt tin đăng.
Dữ liệu hoàn toàn là mẫu, không kết nối database đang thảo luận.

## Đường dẫn

| Đường dẫn                 | Nội dung                                                                        |
| ------------------------- | ------------------------------------------------------------------------------- |
| `/admin`                  | Chuyển tới danh sách người dùng                                                 |
| `/admin/users`            | 9 tài khoản mẫu; tìm kiếm, lọc, sắp xếp, phân trang và xuất CSV                 |
| `/admin/users/USR-000128` | Hồ sơ Nguyễn Minh Anh; có cả hoạt động đi thuê và cho thuê                      |
| `/admin/users/[id]`       | Thông tin, hoạt động, ghi chú và lịch sử quản trị theo tài khoản mẫu            |
| `/admin/moderation`       | 15 tin trong hàng đợi; lọc, sắp xếp và phân trang                               |
| `/admin/moderation/[id]`  | Xem thông tin, phê duyệt, yêu cầu sửa hoặc từ chối tin mẫu                      |
| `/admin/appointments`     | Danh sách và thông tin lịch hẹn; quản trị viên không xác nhận lịch thay hai bên |

Các mục trong sidebar đều có màn riêng; xem bảng các màn bổ sung bên dưới.

## Tương tác

- Thẻ số liệu ở danh sách người dùng/kiểm duyệt có thể bấm để áp dụng bộ lọc.
- Tìm kiếm bỏ qua dấu tiếng Việt và hoa/thường. CSV lấy toàn bộ kết quả đã lọc,
  không chỉ trang hiện tại; chỉ xuất email/số điện thoại rút gọn trong mẫu.
- Các thao tác tài khoản và quyết định kiểm duyệt cần lý do ít nhất 10 ký tự.
  Hành động và ghi chú được thêm vào lịch sử quản trị của tài khoản liên quan.
- Thay đổi trạng thái tin đồng bộ giữa hàng đợi, chi tiết tin và hồ sơ chủ nhà.
- Tab hồ sơ hỗ trợ phím trái/phải, Home/End; bảng dài cuộn ngang ở màn hình nhỏ.
- Thông báo, lỗi nhập và trạng thái trống dùng component chung của Web. Dialog
  hỗ trợ Escape, giữ focus và trả focus về nút mở khi đóng.
- Hội thoại chỉ có metadata và trạng thái phản hồi, không chứa nội dung tin nhắn
  riêng tư. Lịch hẹn là thông tin theo dõi, không có nút duyệt/hủy thay người dùng.

## Nguồn dữ liệu và giới hạn

`src/features/admin/data/admin.server.ts` là đầu mối dữ liệu server, đọc fixtures
trong `mocks` và danh mục phòng qua `features/rentals/data/rentals.server.ts`.
`AdminProvider` nhận dữ liệu từ server, giữ các thay đổi mẫu trong bộ nhớ khi điều
hướng client bên trong `/admin`. Tải lại trang sẽ đưa dữ liệu về trạng thái ban đầu.
Chỉ số và bộ lọc được tính từ cùng nguồn dữ liệu.

`AdminUser`, `AdminListing` và các kiểu còn lại là view model riêng cho màn quản trị;
role, trạng thái lịch hẹn và kiểu phòng vẫn dùng từ `@dwell/types`.

Đường dẫn Admin hiện có thể mở trực tiếp để xem bản mẫu. Tên quản trị viên trên
header là danh tính minh họa, không phải phiên đăng nhập đã được xác thực. Khi nối
API, cần xác thực JWT, phân quyền Admin và phạm vi đọc/ghi từ Backend; việc dựng
menu hoặc ẩn nút ở Web không thay thế kiểm tra quyền. Chưa có thao tác sửa tài
khoản, duyệt tin hoặc xuất dữ liệu thật.

## Các màn bổ sung

| Đường dẫn | Nội dung |
| --- | --- |
| `/admin/services` | 12 gói, 20 đăng ký; tìm kiếm, lọc, phân trang, nhân bản, ngừng/công bố |
| `/admin/services/new` | Tạo gói: thông tin, giá, thời hạn, quyền lợi, điều kiện và nội dung hiển thị |
| `/admin/services/[id]` | Chi tiết/cập nhật gói; gói đã có đăng ký chỉ đọc thông số thương mại |
| `/admin/finance` | Tổng quan, doanh số theo gói, khách hàng/chuyển đổi, báo cáo/đối soát; xuất CSV |
| `/admin/payments` | Đơn hàng, giao dịch cần xử lý, chi tiết và ghi chú nội bộ |
| `/admin/invoices` | Yêu cầu hóa đơn, phát hành/điều chỉnh và theo dõi xử lý nội bộ |
| `/admin/feedback` | Phản hồi, hàng đợi ưu tiên, trả lời, phân công, ghi chú, lịch sử và báo cáo |

Chi tiết kiểm duyệt có sáu nhóm checklist, ghi chú, ảnh phóng lớn, chi phí, điều kiện
thuê và lịch sử. Dữ liệu video hiện chỉ có thời lượng minh họa, chưa có tệp phát.
Tin `LST-000927` có video 29 giây, không đủ yêu cầu 30 giây nên chặn phê duyệt;
có thể chọn nhóm cần sửa và gửi yêu cầu bổ sung. Các tin khác có thể thử duyệt khi
đạt đủ sáu nhóm. Checklist và lý do được chụp lại trong sự kiện quyết định.

Lịch hẹn mở rộng thành 24 hồ sơ có metadata tạo lịch và chăm sóc. Hạn chăm sóc
là thời điểm buổi xem thực tế cộng 5 ngày; không suy đoán buổi xem đã diễn ra chỉ
vì giờ hẹn đã qua. Admin ghi kết quả thuê, người phụ trách, nội dung trao đổi và
hoàn tất công việc, không thay đổi giờ/trạng thái cuộc hẹn thay người dùng.

`OperationsProvider` giữ trạng thái tương tác mẫu cho các màn mới. Gói dịch vụ
đã có đăng ký khóa giá/quyền lợi; đăng ký giữ bản chụp giá và quyền lợi riêng.
Bản nháp chỉ cần tên; công bố cần cấu hình hợp lệ và xác nhận. Đổi đối tượng áp
dụng đặt lại nhóm/quyền lợi. Lưu gói không tạo đăng ký, thanh toán hay cấp lượt.

Trạng thái xử lý nội bộ của thanh toán/hóa đơn độc lập với trạng thái giao dịch,
kích hoạt và phát hành. Ghi chú không xác nhận tiền hoặc gọi nhà cung cấp hóa đơn.
Báo cáo tài chính đọc cùng đơn hàng mẫu, cộng tiền thu đã xác minh theo mốc thanh
toán; quyền lợi sử dụng là ảnh chụp đăng ký đang hiệu lực. Chưa có dữ liệu phiên
mua nên các bước chuyển đổi chỉ tính từ đơn hàng, không bịa lượt xem gói.

Phản hồi lấy nội dung minh họa từ HTML thiết kế, gắn người dùng/tham chiếu trong
catalog mẫu. Trả lời, ghi chú và chuyển trạng thái cần nội dung tối thiểu 10 ký tự.
Chỉ đóng sau khi giải quyết; hồ sơ đóng chỉ đọc. Chưa cấu hình SLA nên không gắn
nhãn quá hạn. Mọi câu trả lời chỉ lưu trong bộ nhớ, không gửi thông báo thật.

## Quản trị cộng tác viên

Mục Cộng tác viên trong menu mở `/admin/collaborators`, gồm tổng quan, hồ sơ, phân
công, lịch dẫn khách và xác minh/hiệu suất. Xem [hướng dẫn CTV](collaborator-preview.md).

### Tài chính

`/admin/finance` dùng bộ dữ liệu minh họa riêng theo mẫu thiết kế ngày 02/11/2026, 10:35 (UTC+7). Trong kỳ mặc định 04/10–02/11, 45 đơn đã xác minh có doanh số 6.945.000 đ và hoàn tiền 398.000 đ. Các chỉ số, biểu đồ, bảng gói bán chạy và cảnh báo được tính từ cùng bộ dữ liệu. Biểu đồ dùng Chart.js 4.4.1 cài trong workspace, theo cấu hình HTML thiết kế và không tải từ CDN.

Nguồn dữ liệu đi qua `features/admin/data/finance.server.ts`. Danh mục Combo trong bản mẫu tài chính độc lập với danh mục gói thử nghiệm ở Dịch vụ/Thanh toán; liên kết cảnh báo mở trang tra cứu tương ứng. Đổi kỳ, lọc gói ở các tab phân tích, xuất CSV và làm mới hoạt động trong giao diện. Làm mới đọc lại dữ liệu mẫu và giữ nguyên bộ lọc. Chưa kết nối API báo cáo tài chính thật.

Giao diện đủ bốn tab theo HTML gốc: tổng quan, phân tích doanh số, khách hàng và phễu chuyển đổi, báo cáo và đối soát. Nút xuất báo cáo mở hộp chọn một trong năm loại CSV. Trang dùng cùng chiều rộng và khoảng cách ngoài của AdminShell; không giới hạn riêng ở 1120px.
