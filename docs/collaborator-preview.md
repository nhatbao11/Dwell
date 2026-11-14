# Khu vực cộng tác viên

Tài khoản CTV tại `/admin/collaborators/directory` dùng Backend thật. Chỉ Admin được
tạo tài khoản, đặt mật khẩu ban đầu và cấp vai trò `COLLABORATOR`; không có luồng tự
đăng ký hoặc gửi hồ sơ xin làm CTV. Admin bàn giao thông tin đăng nhập qua kênh riêng.
CTV đăng nhập bằng tài khoản được cấp và có thể đổi mật khẩu trong cài đặt tài khoản.

API `POST /api/v1/admin/users/collaborators` yêu cầu JWT Admin, mật khẩu hiện tại của
Admin và lý do cấp tài khoản. Tạo user, vai trò và lịch sử trong cùng transaction;
không trả mật khẩu/token, không tự đánh dấu liên hệ đã xác minh. Không cần migration mới.

Các luồng phân công, lịch dẫn khách và báo cáo bên dưới vẫn là bản mẫu dùng dữ liệu
trong bộ nhớ. Tạo tài khoản thật chưa tự tạo hồ sơ vận hành trong bộ dữ liệu mẫu này.

| Đường dẫn                               | Nội dung                                                       |
| --------------------------------------- | -------------------------------------------------------------- |
| `/collaborator`                         | Tổng quan, việc mới, việc cần làm và lịch xem sắp tới          |
| `/collaborator/jobs`                    | Công việc đang xử lý; tìm kiếm, lọc, sắp xếp và phân trang     |
| `/collaborator/jobs/[id]`               | Nhu cầu thuê, nhận/từ chối, liên hệ, lịch và báo cáo           |
| `/collaborator/schedule`                | Hôm nay, tuần này, danh sách; đề xuất lịch và báo cáo buổi xem |
| `/collaborator/history`                 | Công việc đã kết thúc, kết quả và xác minh của Admin           |
| `/collaborator/settings`                | Hồ sơ chỉ đọc, lịch sẵn sàng, khu vực và trạng thái nhận việc  |
| `/admin/collaborators`                  | Tổng quan quản trị cộng tác viên                               |
| `/admin/collaborators/directory`        | Tạo tài khoản CTV, tìm kiếm và mở chi tiết tài khoản thật      |
| `/admin/collaborators/assignments`      | Nhu cầu đủ điều kiện, phân công, tra cứu công việc             |
| `/admin/collaborators/assignments/[id]` | Thu hồi, chuyển giao, xác minh/yêu cầu bổ sung báo cáo         |
| `/admin/collaborators/schedule`         | Tra cứu lịch theo CTV, thời gian, xác nhận và trạng thái       |
| `/admin/collaborators/results`          | Hàng đợi xác minh và hiệu suất theo kỳ phân công               |

## Cách thử

- Chọn Đầy đủ, Đang tải, Trống hoặc Lỗi tải trên thanh điều khiển dữ liệu mẫu.
  Thử lại khôi phục chế độ Đầy đủ. Chuyển chế độ không xóa các thay đổi trong phiên.
- CTV mẫu là Trần Minh Quân (`CTV-000214`). Mốc thời gian mô phỏng là
  **02/11/2026 08:40, giờ Việt Nam**, giúp lịch hôm nay và hạn nhận việc trong ảnh
  vẫn có thể trải nghiệm ở thời điểm khác.
- Mở `ASG-2026-1102-0031` để nhận việc, cập nhật liên hệ và đề xuất lịch. Thử
  02/11 lúc 09:30 để thấy lỗi trùng lịch; 03/11 lúc 18:00 là một khung giờ trống.
- Lịch `APT-2026-1101-0100` đã qua giờ, đủ xác nhận và chưa báo cáo: có thể ghi kết
  quả để chuyển công việc sang Chờ Admin xác minh.
- Admin có thể mở `ASG-2026-1029-0025` để xác minh báo cáo mẫu có sẵn. Khi hoàn tất,
  công việc xuất hiện trong Lịch sử của CTV với nhãn Đã xác minh.
- Dùng liên kết “Xem khu vực CTV” từ Admin để xem thay đổi đồng bộ trong cùng phiên.
  Điều hướng bằng liên kết hoặc nút quay lại giữ trạng thái; tải lại trang khôi phục mẫu.

## Quy tắc của giao diện mẫu

- Chỉ hiện thông tin điện thoại rút gọn khi CTV đã nhận việc còn hiệu lực và quyền
  CTV đang được phê duyệt. Công việc bị thu hồi, chuyển giao hoặc kết thúc đóng
  phần liên hệ. Không gọi điện hoặc gửi tin nhắn thật từ bản dựng.
- Phân công mới cần nhu cầu đang mở, đã đồng ý liên hệ, chưa có phân công còn hiệu
  lực; CTV phải được phê duyệt, đang nhận việc, có khu vực và lịch sẵn sàng phù hợp.
  Hạn liên hệ sau hạn nhận việc. Chuyển giao giữ lịch sử cũ và cấp phân công mới.
- Chỉ nhận/từ chối việc của CTV hiện tại khi còn hạn. Tạm không nhận việc mới không
  đóng các công việc đã nhận; tạm ngừng quyền CTV chặn cập nhật và quyền liên hệ.
- Lịch đề xuất luôn chờ xác nhận của **người thuê và chủ nhà**. CTV/Admin không xác
  nhận thay hai bên. Lịch của một CTV cần cách nhau ít nhất 60 phút trong bản mẫu.
- Báo cáo cần sau giờ hẹn, đủ xác nhận, còn quyền công việc và mô tả tối thiểu 10
  ký tự. Báo cáo gửi lại giữ lịch sử cũ; báo cáo đã xác minh khóa chỉnh sửa.
- Chỉ Admin xác minh hoàn tất; yêu cầu bổ sung/từ chối xác minh trả việc về Đang
  thực hiện. Xác minh không tạo hợp đồng thuê, thanh toán hoặc hoa hồng.
- Lịch sẵn sàng cần ít nhất một khu vực và một khung giờ hợp lệ, không chồng nhau.

## Tổ chức mã

`features/collaborator/data/collaboration.server.ts` đọc fixtures server-only.
`CollaborationProvider` được đặt trong root layout để hai khu vực Admin/CTV dùng
chung thay đổi mẫu khi chuyển route. `preview-transitions.ts` chỉ mô phỏng thao tác
UI; không phải API hoặc lớp xác thực. Các view model riêng nằm trong feature;
trạng thái lịch dùng `AppointmentStatus` của `@dwell/types`. Các User ID trong
catalog CTV có tiền tố `USR-CTV-` để tránh trùng người trong catalog Admin hiện có.

Khi tích hợp thật, thay fixtures và provider bằng các REST endpoint độc lập có
phân trang, JWT và kiểm tra RBAC/phạm vi phân công tại Backend. Không gửi toàn bộ
fixtures cho client khi đã có dữ liệu thật. Quyền hiển thị trên Web không thay thế
kiểm tra quyền đọc thông tin liên hệ và quyền cập nhật tại API.
