# Phân quyền thật và Admin đầu tiên

Đăng ký tài khoản vẫn chỉ cấp `TENANT` hoặc `LANDLORD`. `ADMIN` và `COLLABORATOR` không được nhận từ body đăng ký. Backend kiểm tra quyền từ database cho mỗi request; đổi giao diện hoặc sửa sessionStorage không cấp thêm quyền.

## Khởi tạo Admin đầu tiên

1. Đăng ký tài khoản bằng Web hoặc Swagger để backend kiểm tra dữ liệu và hash mật khẩu.
2. Kiểm tra `apps/api/.env` đang trỏ đúng database phát triển. Chạy migration nếu dùng database mới:

```bash
npm run db:migrate --workspace=@dwell/api
```

3. Từ thư mục gốc dự án, thay email bằng tài khoản đã đăng ký:

```bash
npm run admin:bootstrap --workspace=@dwell/api -- --email email-cua-ban@example.com
```

Lệnh tự build, tìm tài khoản đang hoạt động, **thay thế** các vai trò cũ bằng ADMIN duy nhất và ghi lịch sử trong cùng transaction. Các phiên cũ bị thu hồi; đăng nhập lại để vào khu vực quản trị. Không sửa password hash. Advisory lock tuần tự hóa bootstrap và thay đổi quyền; nếu đã có bất kỳ Admin nào, lệnh từ chối.

Không cần tự sửa bảng hoặc chạy SQL để tạo Admin trong luồng thông thường. Admin tiếp theo được cấp từ **Quản lý người dùng → dấu ba chấm → Quản lý vai trò**. Không có tab Phân quyền riêng; URL cũ `/admin/permissions` chuyển về danh sách người dùng.

## Vai trò và nhóm tài khoản

- Khách hàng: TENANT, LANDLORD hoặc cả hai; sau này bật nhu cầu cho thuê không phải bỏ quyền thuê.
- Nhân sự: ADMIN hoặc COLLABORATOR, đúng một vai trò nội bộ. Giao diện không đưa Admin sang khu vực thuê chỉ vì có role mặc định lúc đăng ký.
- Chuyển khách hàng sang nội bộ cần xác nhận email mục tiêu, mật khẩu của Admin thực hiện và lý do. Nên dùng tài khoản riêng cho nhân sự. Thông tin và lịch sử giữ nguyên, vai trò khách hàng được thu hồi và phiên bị thu hồi.
- Đổi ADMIN/CTV là thay thế, không cộng dồn. Ngừng truy cập dùng khóa tài khoản; không xóa role cuối để tạo tài khoản hoạt động không quyền.

Không cho tự khóa/tự hạ quyền Admin, không cho mất Admin hoạt động cuối cùng. Backend kiểm tra lại người thực hiện bên trong transaction; hai Admin đồng thời hạ quyền nhau chỉ một thao tác thành công. Tất cả mutation yêu cầu xác nhận lại mật khẩu và lý do, giới hạn 15 yêu cầu/phút.

## API và giới hạn hiện tại

API chuẩn là `/api/v1/admin/users`, có trong Swagger `/api/docs`. Web dùng cookie HttpOnly qua Route Handler để vận chuyển token; Nest quyết định quyền và lưu DB. Mobile dùng cùng API với Bearer token.

Xem [đối chiếu từng trường giao diện, endpoint và phần DB còn thiếu](05-user-management.md). Cấp CTV không đồng nghĩa nghiệp vụ công việc/lịch dẫn khách đã kết nối API. MFA, khôi phục tài khoản, gửi OTP/email xác minh và chuyển nhân sự về khách hàng vẫn là các tính năng riêng chưa triển khai.

## Những gì học được

- **Authentication**: xác minh tài khoản và phiên.
- **Reauthentication**: xác nhận lại danh tính bằng mật khẩu trước thao tác nhạy cảm; đây không phải MFA.
- **Authorization / RBAC**: kiểm tra quyền thực hiện thao tác qua `JwtAuthGuard`, `RolesGuard`, `@Roles('ADMIN')`.
- **DTO validation**: giới hạn body, query, UUID và phân trang; từ chối trường thừa.
- **Database transaction**: thay đổi quan hệ vai trò và ghi lịch sử cùng thành công hoặc cùng rollback.
- **Concurrency control**: khóa hàng tài khoản khi thay đổi quyền để xử lý yêu cầu đồng thời.
- **Idempotency**: gửi cập nhật cùng trạng thái không tạo thay đổi trùng.
- **Audit trail**: biết ai thay đổi, cho ai, quyền nào, lúc nào và vì sao. API chỉ đọc lịch sử, không sửa/xóa.
- **Bootstrap**: thao tác vận hành một lần để tạo Admin đầu tiên, trước khi có người quản trị hệ thống.
- **Integration / E2E testing**: kiểm tra qua HTTP và database, bao gồm 401, 403, gửi trùng và quyền thay đổi khi JWT vẫn còn hạn.

Test tự động dùng PostgreSQL riêng qua `TEST_DATABASE_URL`, đã migrate, không dùng database production. `npm test --workspace=@dwell/api` sẽ bỏ qua các ca cần DB nếu thiếu biến này.

Tài liệu NestJS chính thức: [Guards](https://docs.nestjs.com/guards), [Authorization](https://docs.nestjs.com/security/authorization), [Validation](https://docs.nestjs.com/techniques/validation), [OpenAPI](https://docs.nestjs.com/openapi/types-and-parameters), [Testing](https://docs.nestjs.com/fundamentals/testing).
