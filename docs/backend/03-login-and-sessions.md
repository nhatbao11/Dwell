# Bài 03 — Đăng nhập, JWT và quản lý phiên

Backend Nest quản lý tài khoản và phiên; Supabase ở bước này cung cấp PostgreSQL. Không sử dụng Supabase Auth. API dùng chung cho Web/Mobile, không phụ thuộc Next Server Actions.

## 1. Các endpoint

| Endpoint dưới `/api/v1` | Đầu vào | Kết quả |
| --- | --- | --- |
| `POST /auth/register` | Tên, email, số điện thoại, password, initialRole | `201`: tạo tài khoản, chưa đăng nhập |
| `POST /auth/login` | Email + password | `200`: tài khoản an toàn + access/refresh JWT |
| `GET /auth/me` | `Authorization: Bearer <accessToken>` | `200`: tài khoản và vai trò hiện tại từ DB |
| `POST /auth/refresh` | `{ "refreshToken": "..." }` | `200`: cặp token mới, refresh cũ đã dùng |
| `POST /auth/logout` | Bearer access token | `200`: thu hồi phiên hiện tại |

Sai thông tin đăng nhập hoặc tài khoản bị vô hiệu hóa đều trả `401 INVALID_CREDENTIALS`, không phân biệt email có tồn tại hay không. Dữ liệu sai/trường thừa trả 400. Rate limit theo IP: đăng ký 5, đăng nhập 10, refresh 20 yêu cầu/phút. Mật khẩu không được trim. Email được trim và lowercase.

Đăng nhập hiện cho phép tài khoản chưa xác minh email/điện thoại; response vẫn thể hiện `emailVerifiedAt` và `phoneVerifiedAt` là null. Không dùng số điện thoại chưa xác minh làm định danh đăng nhập. Quên mật khẩu qua email đã triển khai: xem [luồng khôi phục và cấu hình mail](07-password-reset.md). Xác minh email, OTP, MFA và chính sách bắt buộc xác minh trước các nghiệp vụ nhạy cảm vẫn là các bước tiếp theo.

## 2. Đọc mã theo thứ tự và hiểu vì sao

1. `dto/login.dto.ts`: **DTO + validation** kiểm tra dữ liệu từ bên ngoài; TypeScript không tự bảo vệ JSON khi chạy.
2. `auth.controller.ts`: chuyển HTTP request thành lời gọi service, đặt status code, quota, cache header và tài liệu Swagger.
3. `password.service.ts`: `argon2.verify` kiểm tra mật khẩu trên hash có salt. Không so sánh mật khẩu với hash bằng `===`. Khi email không tồn tại vẫn chạy verification bằng hash giả; điều này giảm khác biệt công việc xử lý rõ rệt, không cam kết mọi request có thời gian giống nhau.
4. `sessions.service.ts`: **authentication** (xác định danh tính), cấp token, refresh rotation, replay detection và thu hồi phiên. Khóa DB được dùng khi tạo phiên/đổi refresh token.
5. `guards/jwt-auth.guard.ts`: **authentication guard** kiểm tra JWT và trạng thái phiên trước controller. Đầu vào sai chữ ký/hết hạn → 401; lỗi database vẫn là lỗi hệ thống, không bị che thành sai mật khẩu.
6. `guards/roles.guard.ts` và `decorators/roles.decorator.ts`: **authorization/RBAC** kiểm tra vai trò mà endpoint yêu cầu. Dùng `@UseGuards(JwtAuthGuard, RolesGuard)` và `@Roles("ADMIN")` cho một route dành riêng cho admin. `/me` và logout cho mọi tài khoản đã đăng nhập nên không đặt danh sách vai trò giới hạn.
7. `decorators/current-user.decorator.ts`: lấy danh tính đã được guard kiểm tra. Client không được gửi userId để quyết định đang thao tác thay ai.
8. `config/auth.config.ts`: kiểm tra secret khi khởi động; không có secret mặc định. `auth.module.ts` đăng ký và export provider cần thiết qua **Dependency Injection**.

Các đường dẫn mã ở trên thuộc `apps/api/src/modules/auth`, trừ file cấu hình nằm trong `apps/api/src/config`.

## 3. Access token khác refresh token như thế nào?

**JWT** là token có payload và chữ ký, không phải dữ liệu mã hóa. Không đưa password, hash hay thông tin cá nhân vào payload. Access token ở đây có `sub` (user ID), `sid` (session ID), `jti` (token ID), `type`, `iss`, `aud`, `iat`, `exp`. Refresh token có type/audience khác và khóa ký riêng. Verification chỉ chấp nhận HS256, đúng issuer/audience/type và còn hạn; chỉ decode mà không verify là không đủ.

- **Access token**: hạn 15 phút, dùng gọi API cần đăng nhập.
- **Refresh token**: đổi token, không dùng gọi `/me`. Hạn tối đa của phiên là 7 ngày kể từ đăng nhập, refresh không kéo dài hạn đó.
- **Session**: một lần đăng nhập trên một thiết bị/client. Hai lần đăng nhập tạo hai phiên độc lập.

Mỗi request được bảo vệ đều đọc phiên và vai trò trong DB: logout/vô hiệu hóa tài khoản/thay đổi vai trò có hiệu lực với các request tiếp theo mà không phải đợi JWT hết hạn. Đánh đổi là có thêm truy vấn DB; đây là lựa chọn của Dwell cho việc thu hồi phiên, không phải yêu cầu bắt buộc của mọi hệ thống JWT. Request đã bắt đầu trước khi logout không thể bị thu hồi ngược thời gian.

Response có token và `/me` đặt `Cache-Control: no-store`. Ứng dụng cần HTTPS khi triển khai, không log token. Web/Mobile chưa được nối form trong bài này. Mobile cần secure storage của hệ điều hành; với Web cần thiết kế transport/storage phù hợp trước khi nối form, không mặc định ghi refresh token vào localStorage. Hiện API nhận/trả token JSON, chưa triển khai cookie authentication nên chưa có flow CSRF cho cookie.

## 4. Vì sao phải lưu phiên và lịch sử token?

| Thay đổi DB | Mục đích |
| --- | --- |
| `users.disabled_at` | Chặn đăng nhập và sử dụng phiên khi tài khoản bị vô hiệu hóa; không xóa tài khoản |
| `auth_sessions` | Gắn user với phiên, hạn tuyệt đối và thời điểm thu hồi |
| `refresh_tokens` | Lưu SHA-256 của JWT, session, hạn và thời điểm token đã dùng |

Không lưu refresh token thô. SHA-256 phù hợp ở đây vì token được ký bằng secret ngẫu nhiên mạnh và có ID ngẫu nhiên; mật khẩu con người vẫn dùng Argon2id. Không thay Argon2 bằng SHA-256 cho password.

```mermaid
sequenceDiagram
    participant C as Web / Mobile
    participant A as Nest API
    participant D as PostgreSQL
    C->>A: Email + password
    A->>D: Đọc account và hash
    A->>A: Argon2 verify
    A->>D: Transaction tạo session + hash refresh token
    A-->>C: Access JWT + Refresh JWT
    C->>A: GET /auth/me với access JWT
    A->>A: Verify chữ ký, type, audience, expiry
    A->>D: Kiểm tra phiên + tài khoản + roles
    A-->>C: Account an toàn
    C->>A: POST /auth/refresh với refresh JWT
    A->>D: Transaction: khóa hàng session FOR UPDATE
    alt Token chưa dùng, phiên còn hiệu lực
        A->>D: Đánh dấu token đã dùng + thêm hash token mới
        A-->>C: Cặp token mới
    else Token đã dùng bị gửi lại
        A->>D: COMMIT thu hồi toàn bộ phiên
        A-->>C: 401, phải đăng nhập lại
    end
    C->>A: POST /auth/logout với access JWT
    A->>D: revoked_at = thời điểm hiện tại
    A-->>C: loggedOut = true
```

**Refresh token rotation**: refresh thành công thì token cũ không dùng lại được. **Replay detection**: token cũ xuất hiện lại thì thu hồi phiên, kể cả cặp token mới. Vì vậy client phải chỉ chạy **một yêu cầu refresh tại một thời điểm** (single-flight); các request khác chờ cùng kết quả. Không retry mù cùng refresh token sau lỗi mạng vì server có thể đã đổi token trước khi response bị mất. Luồng hiện tại chọn chính sách nghiêm: mất response hoặc refresh đồng thời có thể buộc đăng nhập lại.

**Transaction / row lock / concurrency**: `SELECT ... FOR UPDATE` trên session tuần tự hóa các yêu cầu refresh cùng phiên. Việc đánh dấu token cũ và tạo token mới cùng commit hoặc cùng rollback. Với replay, service phải commit `revoked_at` rồi mới ném 401 bên ngoài transaction; ném ngay bên trong callback sẽ rollback chính việc thu hồi.

Access token cũ vẫn có thể dùng sau một lần refresh bình thường, tới khi hết hạn/phiên bị thu hồi. Rotation áp dụng cho refresh token, không tự động làm mọi access token cũ hết hiệu lực.

## 5. Migration Supabase phát triển

`apps/api/.env` được Git bỏ qua. Trong lượt triển khai này đã tạo hai secret ngẫu nhiên khác nhau, chỉ lưu ở file local. Bạn điền PostgreSQL connection string vào `DATABASE_URL` từ Supabase → Connect. Không dùng URL HTTP dự án, anon key hay service-role API key thay PostgreSQL URL.

Nếu địa chỉ direct không truy cập được vì mạng không hỗ trợ IPv6, dùng Session pooler theo hướng dẫn Supabase. Migration cần direct/session connection, tránh transaction pooler cho lệnh migration. Có thể đặt `DIRECT_URL` cho riêng migration; runtime vẫn dùng `DATABASE_URL`. Không bỏ kiểm tra TLS để né lỗi chứng chỉ. Với mật khẩu có ký tự đặc biệt cần percent-encode đúng phần password trong URL.

```bash
# Từ thư mục gốc Dwell, sau khi đã điền apps/api/.env
nvm use
npm run db:migrate --workspace=@dwell/api
npm run dev:api
```

Migration thứ nhất tạo ba bảng đăng ký. Migration thứ hai thêm disabled_at và hai bảng phiên/token. Dùng `migrate deploy` chỉ áp dụng migration còn thiếu; không reset DB, không đụng `dwell_draft` hoặc `auth.users` của Supabase. Schema nghiệp vụ mới là **dwell**; vào Table Editor chọn schema này và refresh. Không chỉnh file SQL của migration đã áp dụng; thay đổi tiếp phải tạo migration mới. Không sửa source trong `src/generated/prisma`: đó là output từ schema, sẽ bị generate ghi đè.

Hai bảng mới bật RLS và không có policy truy cập từ client. Kết nối backend phải có quyền phù hợp; không expose schema dwell cho Data API. RLS không thay authorization trong Nest.

Không khai báo đã migrate thành công lên Supabase trước khi lệnh thực tế chạy được. Nếu DATABASE_URL chưa điền, chỉ migration và kiểm thử ở PostgreSQL local được xác nhận.

## 6. Thao tác đầu đến cuối bằng Swagger

Mở <http://localhost:4000/api/docs>:

1. Register một email mới như bài 02.
2. Login bằng email đó và mật khẩu; kiểm tra response có user, accessToken, refreshToken, expiresIn và refreshExpiresAt.
3. Bấm **Authorize** ở Swagger, dán **accessToken** (không phải refreshToken). Swagger tự thêm tiền tố Bearer.
4. Gọi `GET /auth/me`; thử xóa token để thấy 401.
5. Gọi refresh bằng refreshToken. Lưu cặp mới và cập nhật accessToken trong Authorize. Token refresh cũ không dùng lại; cố gửi lại sẽ thu hồi phiên.
6. Gọi logout với access token còn hiệu lực; gọi `/me` lại sẽ nhận 401. Đăng nhập lại để tạo phiên mới.

## 7. Kiểm thử và kiến thức đã học

`tests/login.test.mjs` kiểm tra luồng thật qua HTTP/PostgreSQL: token hash, thông tin đăng nhập sai, tài khoản vô hiệu hóa, token hết hạn/sai chữ ký/sai audience/algorithm/type, refresh rotation/replay/concurrency, logout theo thiết bị, phiên hết hạn, role guard và validation/rate limit. Provider test-only minh họa route admin; không có endpoint thử nghiệm đó trong ứng dụng chạy thật.

Test DB dùng `TEST_DATABASE_URL` trỏ database riêng đã migrate; không dùng Supabase phát triển đang chứa dữ liệu làm test DB. CI đã có PostgreSQL service riêng. Không có biến này thì tests DB được báo skipped; không coi skipped là đã kiểm tra database.

Các từ khóa bạn vừa học: **Authentication** (xác thực), **Authorization** (phân quyền), **JWT claims / signing / verification**, **Bearer token**, **session revocation**, **refresh rotation**, **replay attack detection**, **RBAC**, **guard**, **custom decorator**, **Dependency Injection**, **database transaction**, **row-level locking**, **race condition**, **secret management**, **OpenAPI security scheme**, **unit / integration / E2E tests**.

Bài tập đọc mã: tại sao logout cần lưu trạng thái ở DB nếu JWT đã có hạn? Tại sao refresh token đã dùng không được xóa ngay? Tại sao thu hồi phiên rồi ném lỗi bên trong transaction có thể khiến việc thu hồi mất tác dụng? Vì sao role guard không chỉ tin roles nằm trong JWT?

Chưa có OTP/email verification, password reset, logout-all, API quản trị cấp quyền, tác vụ dọn phiên hết hạn hoặc Redis quota chia sẻ nhiều instance. Đây là phạm vi các bài tiếp theo, không phải các chức năng đã có chỉ nhờ cài JWT.

## Nguồn chính thức và phạm vi áp dụng

- [Nest authentication — hướng dẫn JWT thủ công ở tài liệu v11](https://docs.nestjs.com/v11/techniques/authentication): JwtModule, JwtService, Bearer token và guard. Dự án dùng Nest 12; đây là phương pháp JWT thủ công, không khẳng định là scaffold mặc định của Nest 12.
- [Repository chính thức @nestjs/jwt](https://github.com/nestjs/jwt): API signAsync/verifyAsync và cấu hình secret; package 12.0.3 dùng trong dự án.
- [Nest Guards](https://docs.nestjs.com/guards) và [Custom decorators](https://docs.nestjs.com/custom-decorators): guard chạy trước controller và truyền thông tin đã xác thực vào request.
- [Nest Passport recipe](https://docs.nestjs.com/recipes/passport): mô hình JWT và kiểm tra token; ở đây dùng guard trực tiếp, không cài Passport vì chưa cần nhiều strategy.
- [Supabase: Prisma](https://supabase.com/docs/guides/database/prisma): PostgreSQL connection và cấu hình Prisma.
- [Prisma transactions, API lưu trữ trước ORM 8](https://www.prisma.io/docs/orm/v6/prisma-client/queries/transactions): transaction của Prisma Client. Dự án đang dùng stable 7.10.1, không dùng API Prisma 8 RC.

Thời hạn 15 phút/7 ngày, khóa hàng session và chính sách replay nghiêm là quyết định thiết kế của Dwell, được kiểm thử trong dự án; không phải mọi chi tiết đều do Nest bắt buộc.

## Kết quả migrate Supabase phát triển — 03/11/2026

Đã áp dụng cả `202611030001_registration` và `202611030002_login_sessions`; Prisma báo database up to date. Schema `dwell` có 5 bảng nghiệp vụ auth, role catalog có 5 vai trò. Schema `dwell_draft` vẫn giữ 26 bảng. Đã sửa dấu ngoặc mẫu bao quanh password trong cấu hình local. Không tạo tài khoản thử nghiệm trên Supabase trong bước xác nhận migration.

Kết nối local dùng Session pooler cổng 5432 với `sslmode=verify-full`, CA Supabase tải qua HTTPS từ `https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt`. File CA local ở `apps/api/.certs/supabase-ca.crt`, được Git bỏ qua; đường dẫn `sslrootcert` trong `.env` là đường dẫn tuyệt đối của máy hiện tại. Khi chuyển máy/deploy cần cung cấp CA và cập nhật đường dẫn tương ứng. Đã kiểm tra kết nối TLS phía client và xác minh certificate thành công. Không thay đổi cấu hình SSL enforcement toàn dự án Supabase.
