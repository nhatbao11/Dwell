# Bài 02 — Đăng ký tài khoản

Mục tiêu: gửi một HTTP request thật, kiểm tra đầu vào, băm mật khẩu và lưu tài khoản cùng vai trò vào PostgreSQL. Đây là **account registration**; chưa phải đăng nhập/authentication hay phân quyền truy cập hoàn chỉnh.

## 1. Đọc mã theo luồng

```mermaid
sequenceDiagram
    participant C as Web / Mobile / Swagger
    participant P as ValidationPipe
    participant A as AuthController
    participant S as AuthService
    participant H as PasswordService
    participant D as PostgreSQL qua Prisma
    C->>P: POST /api/v1/auth/register
    alt Body sai hoặc có trường thừa
        P-->>C: 400 VALIDATION_ERROR
    else Body hợp lệ
        P->>A: RegisterDto
        A->>S: register(dto)
        S->>H: hash(password)
        H-->>S: Argon2id hash chứa salt
        S->>D: Tạo user + user_role nguyên tử
        alt Email đã tồn tại, kể cả hai request đồng thời
            D-->>S: Unique constraint violation
            S-->>C: 409 EMAIL_ALREADY_EXISTS qua exception filter
        else Thành công
            D-->>S: Chỉ các cột được select
            S-->>C: 201 qua response interceptor
        end
    end
```

Thứ tự đọc: `dto/register.dto.ts` → `auth.controller.ts` → `auth.service.ts` → `password.service.ts` → `database/prisma.service.ts` → `prisma/schema.prisma` → `auth.module.ts`. Các đường dẫn mã thuộc `apps/api`.

- **DTO / runtime validation:** class mô tả body được phép. TypeScript kiểm tra khi biên dịch; ValidationPipe mới kiểm tra JSON từ mạng khi chạy. Client không được gửi `roles`, `isVerified`, `passwordHash` hay chọn `ADMIN`.
- **Controller / REST endpoint:** nhận HTTP, gọi service. Nest trả `201 Created` cho POST tạo tài nguyên. Controller không tự mở kết nối DB.
- **Service / business logic:** chuẩn hóa tên/email, gọi băm mật khẩu và tạo tài khoản. Email được trim/lowercase theo quy ước sản phẩm; mật khẩu giữ nguyên, kể cả khoảng trắng.
- **Dependency Injection:** module đăng ký provider; Nest truyền PrismaService và PasswordService vào constructor AuthService. Vì vậy kiểm thử có thể thay dependency mà không sửa logic thật.
- **Password hashing:** Argon2id là hàm băm một chiều dành cho mật khẩu; khác mã hóa có thể giải mã. Mỗi lần hash có salt ngẫu nhiên. Sau này đăng nhập dùng `argon2.verify`, không hash lại rồi so sánh chuỗi. Thông số hiện tại: 19 MiB, 2 vòng, parallelism 1; cần benchmark trước triển khai.
- **ORM / Prisma:** ánh xạ model TypeScript với bảng PostgreSQL; `select` chỉ lấy những trường được phép trả về, không lấy password hash.
- **Constraint / concurrency / transaction:** unique email do PostgreSQL thực thi. Không chỉ kiểm tra `findUnique` rồi mới insert vì hai request có thể cùng thấy email chưa tồn tại. Nested write của Prisma tạo tài khoản và vai trò nguyên tử: một phần lỗi thì cả hai không được lưu.

## 2. Thiết kế DB cho bước này

| Bảng | Nội dung và lý do |
| --- | --- |
| `dwell.users` | UUID, tên, email duy nhất, số điện thoại, password hash, thời gian xác minh và tạo/cập nhật. |
| `dwell.roles` | Danh mục vai trò; có thể thêm vai trò bằng migration. Có TENANT, LANDLORD, ENTERPRISE_HR, ADMIN, COLLABORATOR. |
| `dwell.user_roles` | Liên kết nhiều-nhiều: một người sau này có thể vừa thuê vừa cho thuê. Khóa ghép ngăn gán trùng vai trò. |

Đăng ký công khai chỉ nhận một `initialRole`: TENANT hoặc LANDLORD. Có role catalog chưa có nghĩa hệ thống đã có RBAC guards hay API cấp quyền.

Email và điện thoại **chưa xác minh** (`*_verified_at = null`). Số điện thoại hiện chỉ là thông tin liên hệ, chưa unique và chưa dùng đăng nhập/khôi phục tài khoản: không nên để một số chưa xác minh chiếm định danh của người khác. Email hiện là định danh unique; cơ chế xác minh, đăng ký dở dang và phục hồi tài khoản là bước tiếp theo trước phát hành thực tế.

Schema mới là `dwell`, khác bản nháp `dwell_draft` và Supabase `auth.users`. Chưa liên kết Supabase Auth. Không expose schema này cho Supabase Data API; Web/Mobile gọi Nest API. Migration bật RLS, không tạo policy truy cập trực tiếp. Kết nối backend cần tài khoản DB được cấp quyền phù hợp (chủ bảng/BYPASSRLS trong môi trường phát triển); sau này tách quyền runtime và migration rõ ràng. Đừng dùng URL DB hoặc mật khẩu database trong Web/Mobile.

## 3. Chạy và thao tác

Từ thư mục gốc:

```bash
nvm use
npm ci
cp -n apps/api/.env.example apps/api/.env
```

Sửa `DATABASE_URL` trong `.env` theo PostgreSQL **phát triển** của bạn. Không commit file này. Không trỏ lệnh migration vào production khi đang học. URL phải là kết nối PostgreSQL, không phải URL HTTP của Supabase và không phải anon key. Mật khẩu có ký tự đặc biệt cần percent-encode trong URL. Khi dùng Supabase chọn kết nối phù hợp mạng của bạn và cấu hình SSL theo hướng dẫn nhà cung cấp; không tắt xác minh TLS để né lỗi.

```bash
npm run db:migrate --workspace=@dwell/api
npm run dev:api
```

`db:migrate` dùng `prisma migrate deploy`: áp dụng những migration có sẵn, không reset database. Không chạy `db push` hoặc chạy lại SQL thủ công thay migration. Migration trong repository chỉ tạo ba bảng đăng ký, không tạo toàn bộ schema nghiệp vụ thảo luận. Không có migration nào tự chạy khi API khởi động.

Mở <http://localhost:4000/api/docs>, chọn **Auth → POST /api/v1/auth/register → Try it out**, gửi:

```json
{
  "fullName": "Nguyễn Quốc Bảo",
  "email": "bao@example.com",
  "phone": "0912345678",
  "password": "Mat khau hoc backend 2026!",
  "initialRole": "TENANT"
}
```

Kỳ vọng: `201`, `{ success: true, data: ... }`, roles là `["TENANT"]`, không có password/passwordHash/token. Gửi lại email đó nhận `409`. Chọn ADMIN hoặc thêm `isVerified` nhận `400`. Quá 5 yêu cầu đăng ký trong 60 giây trên cùng IP nhận `429` (cả request sai dữ liệu cũng được tính).

Vào Supabase Table Editor chọn schema **dwell** và refresh để xem ba bảng sau khi bạn đã áp dụng migration lên DB phát triển tương ứng. Backend trả ID UUID; không có mã USR giả lập từ giao diện.

## 4. Kiểm thử và giới hạn hiện tại

```bash
npm run format:check --workspace=@dwell/api
npm run lint --workspace=@dwell/api
npm run typecheck --workspace=@dwell/api
npm test --workspace=@dwell/api
```

Unit tests dùng dependency giả cho logic chuẩn hóa/lỗi, và thư viện hash thật để kiểm tra salt và verify. HTTP/database tests dùng Nest app + PostgreSQL thật để kiểm tra persistence, response không lộ hash, validation, duplicate đồng thời, rollback và rate limit. Cấu hình `TEST_DATABASE_URL` trong môi trường chạy test tới **database riêng đã migrate** để bật các test DB; nếu thiếu, chúng được ghi rõ skipped. `node:test` không tự đọc `.env`; export biến trong shell. CI đã có PostgreSQL service riêng và chạy các test này.

Giữ runner `node:test` đang có để không thay bộ công cụ trong bài đăng ký; kiểm thử Nest dùng `@nestjs/testing`. Tên `.spec.ts` đặt cạnh module là quy ước phổ biến và hữu ích, không phải điều kiện để test Nest đúng. Bộ test hiện ở `tests/*.test.mjs`, chạy với output TypeScript đã biên dịch để giữ decorator metadata/DI giống production.

Rate limit hiện lưu trong bộ nhớ một instance; cần shared storage khi chạy nhiều instance và cấu hình proxy đúng. Đăng ký chưa gửi email/OTP, chưa cấp JWT, chưa liên kết form demo trên Web. Đây là API đăng ký dùng thử qua Swagger cho cả Web/Mobile; các bước đó phải triển khai riêng, không giả báo đã xác minh hay đã đăng nhập. Trùng email trả 409 làm lộ tình trạng tồn tại email; cần cân nhắc flow phản hồi chung khi thêm email verification và chống dò tài khoản.

## 5. Bạn đã học được gì?

Sau khi lần theo và gọi thử, bạn đã tiếp xúc với: **REST API, HTTP status codes, DTO, validation, normalization, Dependency Injection, module/provider/controller/service, ORM, migration, primary/foreign/unique keys, many-to-many, atomic transaction, race condition, password hashing/salt, exception handling, response serialization, rate limiting, OpenAPI, unit testing và integration/E2E testing**.

Bài tập đọc hiểu: vì sao kiểm tra email bằng một SELECT trước INSERT vẫn không ngăn đăng ký trùng khi hai request tới cùng lúc? Vì sao có vai trò TENANT trong DB chưa đồng nghĩa đã có authorization? Vì sao biết password hash vẫn không được đưa nó vào response?

## Nguồn chính thức

- [Nest: Modules](https://docs.nestjs.com/modules) và [Providers / DI](https://docs.nestjs.com/providers).
- [Nest: Validation](https://docs.nestjs.com/techniques/validation): DTO class và ValidationPipe.
- [Nest: Encryption and Hashing](https://docs.nestjs.com/security/encryption-and-hashing): Argon2/bcrypt.
- [Nest: Prisma](https://docs.nestjs.com/recipes/prisma): Prisma provider và DI.
- [Prisma: Transactions / nested writes, tài liệu lưu trữ API trước ORM 8](https://www.prisma.io/docs/orm/v6/prisma-client/queries/transactions#nested-writes): tính nguyên tử khi ghi quan hệ.
- [Nest: Rate limiting](https://docs.nestjs.com/security/rate-limiting): ThrottlerGuard, quota và storage.
- [Nest: Testing](https://docs.nestjs.com/fundamentals/testing): TestingModule và override provider; Nest không bắt buộc một runner duy nhất.
- [OWASP: Password Storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html): thông số Argon2id tối thiểu được chọn.

Các quy tắc sản phẩm như chọn email làm định danh và chỉ cho tự đăng ký hai vai trò là quyết định của Dwell; tài liệu Nest hướng dẫn công cụ triển khai, không quyết định nghiệp vụ thay mình.

## Cập nhật sau bài đăng nhập

[Bài 03](./03-login-and-sessions.md) đã thêm login, me, refresh, logout và guards. Trước khi chạy API nay cần thêm JWT_ACCESS_SECRET/JWT_REFRESH_SECRET độc lập tối thiểu 32 byte; file local đã được tạo secret trong lượt triển khai. Phần mô tả “chưa có đăng nhập/JWT” phía trên là phạm vi riêng của bài 02. Migration thứ hai bổ sung bảng phiên; endpoint đăng ký vẫn không tự đăng nhập.
