# Database nháp để thảo luận

[dwell-draft.sql](./dwell-draft.sql) là đề xuất bảng, khóa ngoại và một số ràng buộc
để xem tổng thể trên Supabase. Đây chưa phải migration triển khai. Agent chưa chạy
SQL trên Supabase của bạn và chưa thay dữ liệu mẫu của Web.

Đã kiểm chứng toàn bộ script trong PostgreSQL 16/PostGIS 3.6 tạm trên máy: lần đầu
tạo đủ 26 bảng; chạy lại tái hiện lỗi `42P07: relation "users" already exists`.
File kiểm tra chỉ đọc trả về đủ 26 bảng, không có bảng thiếu. Container kiểm thử
đã được xóa; kết quả này không xác nhận trạng thái database trên Supabase của bạn.

## Xem trên Supabase

1. Dùng một project Supabase dành cho thiết kế/thử nghiệm.
2. Mở SQL Editor, dán toàn bộ `dwell-draft.sql`, bỏ vùng bôi chọn nếu có để chạy
   toàn bộ file theo đúng thứ tự, đọc lại rồi chạy khi bạn muốn tạo
   các bảng nháp để xem. **Thao tác Run thực sự tạo bảng trong project đó**; chỉ mở
   file SQL thì chưa có sơ đồ bảng trong database.
3. Mở Schema Visualizer và chọn schema `dwell_draft` để xem các bảng/khóa ngoại.

Script dùng schema riêng, không sửa bảng ứng dụng trong `public` và không có lệnh
xóa dữ liệu. Nó tạo extension PostGIS trong `extensions` nếu chưa có. Nếu PostGIS
đã cài ở schema khác, script dừng để kiểm tra cấu hình, không tự di chuyển extension.
Nếu `dwell_draft` đã tồn tại nhưng rỗng, script có thể tạo các bảng trong đó. Nếu
bảng đã tồn tại, script dừng, không xóa hay ghi đè; chỉnh file rồi chạy lại không
tự cập nhật các bảng đã tạo. Ta sẽ tạo migration sau khi chốt mô hình.

### Nếu gặp `relation "users" does not exist`

Thông báo này có nghĩa truy vấn không tìm thấy bảng `users` trong ngữ cảnh đang
chạy; chỉ từ thông báo đó chưa xác định được câu lệnh nào lỗi. Bản đầu dùng tên
bảng không kèm schema và `SET LOCAL search_path`, nên phụ thuộc vào transaction
đã thiết lập schema. Nếu chạy riêng một đoạn hoặc dùng truy vấn khác sau `COMMIT`,
thiết lập đó không còn áp dụng.

Bản hiện tại dùng đầy đủ `dwell_draft.users`, `dwell_draft.roles`... trong lệnh tạo
bảng, khóa ngoại, index, seed và comment. Nó không cần `SET search_path` nữa. Cần
copy lại toàn bộ file và chạy từ đầu để các bảng cha có trước các bảng tham chiếu.

Có thể chạy riêng truy vấn **chỉ đọc** sau để kiểm tra trạng thái hiện có trước
khi thử lại:

```sql
SELECT
  to_regclass('dwell_draft.users') AS draft_users,
  to_regclass('public.users') AS public_users;

SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'dwell_draft'
  AND table_type = 'BASE TABLE'
ORDER BY table_name;
```

Giá trị `NULL` ở `draft_users` nghĩa là chưa có bảng tại tên đó trong ngữ cảnh
kiểm tra. Không cần tạo thêm `public.users` để chữa lỗi, cũng không cần xóa schema.
Nếu vẫn lỗi với bản mới, giữ nguyên dữ liệu và lấy thêm dòng `LINE ...` cùng câu
lệnh báo lỗi để xác định đúng điểm dừng.

### Nếu gặp `relation "users" already exists` (`42P07`)

Đây là lỗi khác: bảng đã tồn tại tại nơi lệnh `CREATE TABLE` đang chạy. Bản nháp
chủ động dừng thay vì ghi đè. Không chạy lại lệnh tạo bảng, không xóa bảng và không
thêm hàng loạt `IF NOT EXISTS` để che lỗi khi chưa biết cấu trúc hiện tại.

Chạy riêng [inspect-draft.sql](./inspect-draft.sql). File này chỉ đọc metadata:

- Cho biết `users` đang nằm trong `dwell_draft`, `public` hay `auth`.
- Trả về `existing_tables` và `missing_tables` so với 26 bảng dự kiến.
- Nếu đủ 26 bảng trong `dwell_draft`, mở Schema Visualizer chọn schema đó để xem
  tổng thể. Số lượng đủ chưa chứng minh từng cột/index/constraint đã khớp file mới.
- Nếu thiếu bảng, gửi kết quả kiểm tra để viết phần bổ sung đúng với trạng thái
  hiện có; chưa chạy lại toàn bộ file tạo bảng.

Schema không được cấp quyền cho `anon`/`authenticated`, các bảng bật RLS và chưa
có policy cho client. Không thêm `dwell_draft` vào Exposed schemas chỉ để xem sơ đồ.
Supabase là nơi xem/lưu PostgreSQL; nghiệp vụ vẫn dự kiến đi qua NestJS REST API
cho cả Web và Mobile.

## Các nhóm bảng

| Nhóm             | Bảng                                                              | Mục đích                                                       |
| ---------------- | ----------------------------------------------------------------- | -------------------------------------------------------------- |
| Tài khoản, quyền | `users`, `roles`, `permissions`, `user_roles`, `role_permissions` | Một tài khoản nhiều vai trò; bổ sung vai trò bằng dữ liệu      |
| Vị trí           | `industrial_zones`, `properties`                                  | KCN và khu trọ có tọa độ/PostGIS, hỗ trợ tìm theo bán kính     |
| Phòng, tin đăng  | `rooms`, `room_media`, `listings`                                 | Tách phòng thực tế với nội dung/vòng đời tin đăng              |
| Lưu tin          | `saved_rooms`, `saved_searches`                                   | Lưu phòng và bộ lọc theo tài khoản                             |
| Thuê trọ         | `viewing_appointments`, `bookings`, `rental_contracts`            | Hẹn xem → giữ chỗ → hợp đồng                                   |
| Thu tiền         | `monthly_invoices`, `invoice_items`, `payments`                   | Hóa đơn chi tiết, ghi nhận cọc/thanh toán                      |
| Nhắn tin         | `conversations`, `conversation_members`, `messages`               | Hội thoại theo phòng, thành viên, lịch sử và trạng thái đã đọc |
| Đánh giá         | `reviews`                                                         | Người thuê đánh giá theo hợp đồng; chủ trọ có thể trả lời      |
| Phản hồi Dwell   | `feedback_tickets`, `feedback_replies`                            | Góp ý, báo cáo tin/tài khoản, tranh chấp, hỗ trợ               |
| Vận hành         | `notifications`, `audit_logs`                                     | Thông báo nghiệp vụ và lịch sử thao tác quản trị               |

Chỉ có dữ liệu danh mục vai trò/quyền; không tạo tài khoản đăng nhập, mật khẩu mẫu
hay giao dịch giả. Hiện có **26 bảng**; các bảng nối/chi tiết làm số bảng lớn hơn số
nhóm tính năng.

## Những lựa chọn đang đề xuất

- **Một tài khoản có nhiều vai trò.** Người dùng có thể vừa tìm thuê vừa cho thuê.
  `TENANT`, `LANDLORD`, `ENTERPRISE_HR`, `ADMIN` là vai trò nền tảng. `MODERATOR` và
  `SUPPORT` là hai vai trò bổ sung để bàn, chưa phải tính năng đã triển khai.
- **Khu trọ → phòng → tin đăng.** Chủ trọ quản lý tài sản ở `properties`/`rooms`,
  còn `listings` dùng cho đăng/duyệt/ẩn tin. Đang giả định một tin giới thiệu một
  phòng cụ thể; tin đại diện nhiều phòng cùng loại là quyết định còn mở.
- **Hai nghĩa của phản hồi.** Đánh giá trải nghiệm thuê gắn với hợp đồng, còn góp
  ý/khiếu nại gửi Dwell là ticket có trao đổi hai chiều. Chủ trọ cũng gửi ticket.
- **Admin quản trị dữ liệu nghiệp vụ qua API.** Không đồng nghĩa với việc cấp
  tài khoản PostgreSQL superuser hay đưa password/token vào màn hình quản trị.
  Việc truy cập hội thoại riêng và xuất dữ liệu sẽ cần quyền/phạm vi và audit rõ.
- **Số tiền VND dùng `numeric`, thời gian dùng `timestamptz`.** Ảnh/video/tài liệu
  lưu khóa tham chiếu storage, không lưu file nhị phân trong các bảng này.
- **Giữ phòng và hợp đồng có index duy nhất theo trạng thái.** Đây là ràng buộc
  hỗ trợ, chưa ngăn được mọi trường hợp cạnh tranh giữa nhiều bảng.

## Cần cùng chốt trước khi triển khai

1. **Đăng nhập:** dùng Supabase Auth hay NestJS tự phát hành JWT/refresh token?
   `users.auth_provider/auth_subject` mới là chỗ liên kết; chưa có FK tới
   `auth.users`, bảng thông tin xác thực hoặc cơ chế refresh token.
2. **Đăng ký chủ trọ:** người dùng tự bật vai trò hay cần Dwell xác minh/duyệt?
   Không cho client tự gán vai trò admin hoặc thay `user_roles` trực tiếp.
3. **Cho thuê:** đặt cọc/thanh toán trong Dwell hay chủ nhà xác nhận chuyển khoản?
   Có giữ chỗ theo thời hạn không? Khi nào xác nhận, hoàn cọc, hủy và hết hạn?
4. **Phòng và hợp đồng:** một người đứng tên hay nhiều người đồng thuê? Có quản
   lý theo giường KTX hoặc đặt trước cho khoảng thời gian tương lai không?
5. **Tin đăng:** một tin cho một phòng hay nhiều phòng tương đương? Quy trình
   duyệt, hết hạn, sửa tin đã duyệt và ẩn tin khi hết phòng như thế nào?
6. **Nhắn tin:** hội thoại một người thuê/một chủ theo phòng hay có nhóm? Admin
   đọc khi có báo cáo/tranh chấp hay được xem rộng hơn? Có gửi ảnh/tệp không?
7. **Đánh giá:** chỉ người đã thuê hay cả người đã xem phòng? Chủ trọ chỉ trả lời
   hay cũng đánh giá người thuê? Một lần/hợp đồng hay cho phép nhiều lần?
8. **Quản lý:** giai đoạn đầu có cần hóa đơn, điện nước, hợp đồng đầy đủ chưa?
   Có nhân viên cùng quản lý một khu trọ không? Khi đó thêm bảng phân công.

Phân hệ doanh nghiệp mới giữ vai trò và KCN để không bỏ quên kiến trúc Dwell.
`enterprise_profiles`, nhu cầu chỗ ở số lượng lớn và combo việc làm/chỗ ở sẽ được
thiết kế ở bước riêng khi mở giai đoạn 2.

## Chưa được thực thi bởi bản nháp

- Danh mục quyền không tự áp dụng RBAC, quyền sở hữu hoặc quyền đọc dữ liệu.
  Chưa có API/Guard/RLS policies nghiệp vụ. Việc lọc ghi chú nội bộ, thông tin cá
  nhân và hội thoại vẫn phải được thiết kế khi triển khai.
- Chưa có transaction đặt cọc/đổi trạng thái phòng/kích hoạt hợp đồng/thanh toán.
  Khi triển khai cần cập nhật có điều kiện `WHERE status = 'AVAILABLE'` trong
  transaction, xử lý xung đột, hết hạn và đồng bộ `bookings`/`rooms`/hợp đồng.
- Chưa có kiểm tra trùng khoảng thời gian thuê tương lai, thanh toán trùng webhook,
  hoàn tiền một phần, hủy hóa đơn hoặc nghiệp vụ đổi phòng/chuyển chủ.
- Chưa có cơ chế tính và đối soát tổng hóa đơn với các dòng chi phí. `amount`,
  `total_amount` là snapshot cần được tạo/kiểm tra trong transaction.
- FK thành viên chỉ xác nhận người gửi nằm trong danh sách, chưa chặn người đã
  rời cuộc trò chuyện. Backend phải kiểm tra thành viên còn hiệu lực.
- `updated_at` có giá trị ban đầu nhưng chưa có trigger tự cập nhật. Nhật ký audit
  cũng chưa tự sinh hoặc được bảo vệ khỏi sửa/xóa.
- Tên bảng/cột trong SQL dùng `snake_case`; DTO TypeScript sẽ ánh xạ riêng, không
  trả thẳng toàn bộ dòng database ra Web/Mobile.

Tham khảo: [Supabase Schema Designer](https://supabase.com/features/visual-schema-designer),
[PostGIS](https://supabase.com/docs/guides/database/extensions/postgis),
[Custom schemas](https://supabase.com/docs/guides/api/using-custom-schemas).

## Đánh giá lại theo báo cáo vận hành ngày 03/11/2026

Bản 26 bảng trên chưa bao phủ mua gói/lượt đăng, hóa đơn dịch vụ Dwell và phân công CTV. Xem [bộ tài liệu thảo luận mới](discussion/README.md): đánh giá 31 rule, mô hình/ERD đề xuất và 23 activity diagrams. Đây là thiết kế để thảo luận, chưa sửa SQL cũ và chưa áp dụng lên Supabase.
