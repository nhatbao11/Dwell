# Nối dữ liệu thật vào mẫu Quản lý người dùng

Giao diện mẫu là hợp đồng hiển thị: giữ bố cục danh sách, cột, nhóm thông tin và năm tab hồ sơ. Khi thiếu backend, giữ phần giao diện và ghi rõ chưa kết nối; không dùng dữ liệu mẫu, không dùng số 0 để thay cho dữ liệu chưa biết. Không thêm menu Phân quyền riêng.

## Đối chiếu trường và nguồn dữ liệu

| Phần giao diện                                    | Hiện có                                    | Điều chỉnh / phần còn thiếu                                                                                                                                                                               |
| ------------------------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| User ID, họ tên, email, điện thoại, ngày tham gia | `dwell.users`                              | Danh sách và chi tiết lấy trực tiếp API, UUID thật, không sinh mã USR giả                                                                                                                                 |
| Vai trò                                           | `user_roles`, `roles`                      | Tenant + Landlord có thể cùng tồn tại; Admin / CTV là tài khoản nội bộ, đúng một vai trò                                                                                                                  |
| Trạng thái tài khoản                              | `users.disabled_at`                        | Khóa/mở khóa qua API, ghi lịch sử; khóa thu hồi phiên                                                                                                                                                     |
| Hoạt động gần nhất                                | `auth_sessions.created_at`                 | Hiện chỉ là **đăng nhập gần nhất**, ghi chú trong UI. Chưa có `last_active_at`; không dùng `updated_at` làm hoạt động                                                                                     |
| Xác minh                                          | `email_verified_at`, `phone_verified_at`   | Hiển thị chưa xác minh / một phần / đã xác minh liên hệ. Chưa có gửi OTP/email xác minh, hồ sơ KYC hoặc hàng đợi chờ xác minh                                                                             |
| Bốn ô thống kê                                    | API `/summary`                             | Đếm toàn hệ thống: tổng, có Tenant, có Landlord, chưa xác minh đủ liên hệ. Không suy ra từ một trang dữ liệu                                                                                              |
| Tìm kiếm, phân trang                              | API danh sách                              | Tìm tên/email/điện thoại/UUID; limit tối đa 50. UI hiển thị 6/trang theo mẫu                                                                                                                              |
| Bộ lọc                                            | API danh sách                              | Vai trò (gồm cả Tenant + Landlord), trạng thái, nhóm khách hàng/nội bộ, xác minh có thể kết hợp                                                                                                           |
| Sắp xếp                                           | API danh sách                              | Mới nhất/cũ nhất theo ngày tham gia + UUID để ổn định. Sắp theo mọi hoạt động chưa hỗ trợ và được vô hiệu hóa rõ ràng                                                                                     |
| Xuất danh sách                                    | Các trang API theo bộ lọc                  | CSV tối đa 5.000 tài khoản; vượt ngưỡng yêu cầu thu hẹp bộ lọc. Không có snapshot xuyên các request: xuất lớn cần job/snapshot phía API sau này                                                           |
| Phiên còn hiệu lực                                | `auth_sessions`                            | Đếm phiên chưa thu hồi và chưa hết hạn; có thao tác thu hồi qua API                                                                                                                                       |
| Lịch sử quản trị                                  | `user_audits`                              | Cấp/thu hồi vai trò, bootstrap, khóa/mở khóa, thu hồi phiên; phân trang, người thực hiện, thời gian và lý do                                                                                              |
| Tên hiển thị riêng, thành phố, giới thiệu         | **Chưa có**                                | Đề xuất `user_profiles(user_id PK/FK, display_name?, city?, introduction?, updated_at)` và API đọc/cập nhật hồ sơ; không lấy họ tên thay cho tên hiển thị riêng                                           |
| Ghi chú hỗ trợ nội bộ                             | **Chưa có**                                | Đề xuất `user_notes(id, target_user_id, author_user_id, body, created_at)`; `GET/POST /admin/users/:id/notes`, ADMIN-only, phân trang và kiểm tra độ dài. Chưa dùng audit lý do thay cho ghi chú          |
| Hoạt động đi thuê                                 | `saved_listings` đã chạy                   | Tenant đã lưu tin qua REST API; Admin chưa có endpoint tổng hợp hoạt động này. Search events, liên hệ, hội thoại và lịch xem vẫn chưa triển khai; không suy luận thời gian lưu từ lịch sử tìm kiếm         |
| Hoạt động cho thuê                                | **Chưa có domain API/DB đang chạy**        | Cần listing_versions, listings, moderation_events, subscriptions và entitlement ledger để tính lượt thực tế                                                                                               |
| Hội thoại & lịch hẹn                              | **Chưa có domain API/DB đang chạy**        | Cần conversations, participants, messages, appointments và lịch sử trạng thái; chỉ trả metadata được phép cho Admin, không tự mở nội dung riêng tư                                                        |

`docs/database/dwell-draft.sql` là bản thảo thảo luận ở schema riêng; không coi các bảng trong bản thảo là đã được API sử dụng. Prisma hiện quản lý schema `dwell` cho auth và quản lý tài khoản.

Các trường chưa có được giữ nguyên vị trí trong hồ sơ, có thông báo thiếu nguồn dữ liệu. Các tab nghiệp vụ giữ các nhóm chỉ số, khối thông tin và tiêu đề bảng; chưa kích hoạt thao tác lọc/xem bản ghi khi chưa có nguồn dữ liệu.

## API quản lý tài khoản

Tiền tố `/api/v1/admin/users`, chỉ Admin có phiên hợp lệ được truy cập:

| Method | Path                   | Nội dung                                                                |
| ------ | ---------------------- | ----------------------------------------------------------------------- |
| GET    | `/`                    | `q`, `role`, `group`, `status`, `verification`, `sort`, `page`, `limit` |
| GET    | `/summary`             | Thống kê toàn bộ tài khoản                                              |
| GET    | `/:id`                 | Chi tiết tài khoản và phiên                                             |
| PUT    | `/:id/roles/:role`     | Chuyển sang ADMIN hoặc COLLABORATOR, thay thế vai trò hiện tại          |
| PATCH  | `/:id/status`          | Khóa/mở khóa với `disabled: boolean`                                    |
| POST   | `/:id/revoke-sessions` | Thu hồi phiên đăng nhập                                                 |
| GET    | `/:id/history`         | Lịch sử quản trị có phân trang                                          |

Mọi mutation yêu cầu `reason` (10–500 ký tự), `currentPassword` của Admin thực hiện. Chuyển từ khách hàng sang nội bộ yêu cầu thêm `confirmEmail` đúng tài khoản mục tiêu. Mật khẩu không lưu trong audit. Không cho tự khóa/tự hạ quyền Admin, không để mất Admin hoạt động cuối cùng. Thay đổi quyền thu hồi toàn bộ phiên để đăng nhập lại.

DELETE vai trò nội bộ trả 409 `USE_ACCOUNT_STATUS`: không tạo tài khoản hoạt động không có quyền. Dùng đổi vai trò hoặc khóa tài khoản. Chuyển ngược nhân sự sang khách hàng chưa có API; cần quy trình bàn giao công việc và quyết định nghiệp vụ trước khi mở thao tác này.

## Kiểm tra database và tính nhất quán

Migration `202611040002_user_management` đổi `role_audits` thành `user_audits`, thêm loại sự kiện và chi tiết JSON. Chuẩn hóa tài khoản ADMIN/CTV cũ bị trộn vai trò khách hàng (ADMIN được ưu tiên), ghi sự kiện thu hồi và thu hồi phiên. Không xóa tài khoản, không xóa lịch sử.

Constraint trigger hoãn tới cuối transaction cho phép đổi vai trò nguyên tử nhưng từ chối trạng thái cuối không hợp lệ. Migration `202611040003_role_validation_lock` khóa hàng user khi kiểm tra để đồng bộ thao tác SQL trực tiếp. API còn dùng advisory lock và kiểm tra lại quyền người thực hiện bên trong transaction nhằm tránh hai Admin đồng thời hạ quyền nhau.

Cơ sở hiện tại đáp ứng auth và quản lý tài khoản, **chưa đáp ứng toàn bộ nghiệp vụ của năm tab**. Các bảng còn thiếu triển khai theo từng module, kèm API và kiểm thử; không tạo trước hàng loạt bảng chỉ để lấp giao diện.

Nguồn chính thức: [NestJS Guards](https://docs.nestjs.com/guards), [Validation](https://docs.nestjs.com/techniques/validation), [Testing](https://docs.nestjs.com/fundamentals/testing), [PostgreSQL constraint triggers](https://www.postgresql.org/docs/current/sql-createtrigger.html).
