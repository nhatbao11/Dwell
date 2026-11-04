# Dwell Backend API

NestJS 12, TypeScript strict, ES Modules, Prisma 7 và PostgreSQL. REST API dùng chung cho Web/Mobile, tiền tố `/api/v1`.

## Chạy local

Từ thư mục gốc repository:

```bash
nvm use
npm ci
# Chỉ khi chưa có .env; không ghi đè cấu hình hiện tại.
cp -n apps/api/.env.example apps/api/.env
```

Điền `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` trong `apps/api/.env`. Hai JWT secret phải khác nhau, mỗi secret ít nhất 32 byte. Khi dùng Supabase, xem hướng dẫn kết nối và CA certificate trong [bài 03](../../docs/backend/03-login-and-sessions.md).

```bash
npm run db:migrate --workspace=@dwell/api
npm run dev:api
```

`db:migrate` áp dụng migration còn thiếu, không reset database. Không tự chạy migration khi khởi động API. `dev` tự generate Prisma Client trước khi chạy `nest start --watch`. Npm dùng CLI local; `.nvmrc` chốt Node 22.23.4.

- Swagger: <http://localhost:4000/api/docs>
- OpenAPI JSON: <http://localhost:4000/api/docs-json>
- Liveness: <http://localhost:4000/api/v1/health>

## Cấu trúc

```text
src/
├── main.ts                 # Khởi động ứng dụng
├── app.module.ts           # Lắp ghép các module và provider chung
├── configure-app.ts        # Prefix, validation, CORS, Swagger
├── config/                 # Kiểm tra cấu hình HTTP và JWT
├── common/                 # Exception filter và response interceptor
├── database/               # Prisma provider, quản lý kết nối
├── generated/prisma/       # Output sinh từ schema; không sửa hoặc commit
└── modules/
    ├── auth/               # Đăng ký, đăng nhập, phiên, DTO, guard, decorator
    └── health/             # Controller, module và DTO tài liệu liveness
prisma/
├── schema.prisma           # Mô hình DB
└── migrations/             # Lịch sử thay đổi đã có version
prisma.config.ts            # Cấu hình CLI; ưu tiên DIRECT_URL cho migration
tests/                      # Unit và HTTP/database tests
```

Health trả `{ success: true, data: { status: "ok" } }` để công cụ giám sát kiểm tra HTTP API còn phản hồi. Đây là **liveness**, không xác nhận database sẵn sàng (**readiness**). Không cần service riêng vì handler chỉ trả một giá trị cố định. Giữ DTO để Swagger mô tả đúng response. Xem [Nest health checks](https://docs.nestjs.com/recipes/terminus).

## API và database

| Endpoint dưới `/api/v1`      | Chức năng                                                  |
| ---------------------------- | ---------------------------------------------------------- |
| `POST /auth/register`        | Tạo tài khoản TENANT hoặc LANDLORD                         |
| `POST /auth/login`           | Đăng nhập email/password, cấp access/refresh JWT           |
| `GET /auth/me`               | Đọc tài khoản và vai trò hiện tại; cần Bearer access token |
| `POST /auth/refresh`         | Đổi refresh token một lần lấy cặp token mới                |
| `POST /auth/logout`          | Thu hồi phiên hiện tại; cần Bearer access token            |
| `POST /auth/forgot-password` | Đưa yêu cầu đặt lại mật khẩu vào hàng đợi Redis/BullMQ     |
| `POST /auth/reset-password`  | Đặt mật khẩu mới bằng token một lần và thu hồi phiên cũ    |
| `GET /health`                | HTTP liveness công khai                                    |

Schema `dwell` có `users`, `roles`, `user_roles`, `auth_sessions`, `refresh_tokens`, `password_resets`, `user_audits`. Schema `dwell_draft` là bản nháp riêng. Không sửa migration đã áp dụng hoặc file trong `src/generated/`.

Access token hạn 15 phút; phiên có hạn cố định 7 ngày. Refresh không kéo dài hạn phiên. Dùng lại refresh token cũ sẽ thu hồi phiên đó; client phải tuần tự hóa refresh. Guard kiểm tra phiên, tài khoản và vai trò trong DB.

Response thành công dùng `{ success: true, data }`; lỗi dùng `{ success: false, error: { code, message, details? } }`. ValidationPipe từ chối trường thừa. CORS allowlist không thay xác thực/phân quyền. Rate limit hiện dùng bộ nhớ từng instance; chưa chia sẻ quota qua Redis. Khôi phục mật khẩu hoạt động qua Email Queue (BullMQ + Redis + SMTP Worker); hệ thống **không triển khai gửi mã qua SIM SMS/OTP** (số điện thoại chỉ dùng để liên hệ).

Các biến HTTP tùy chọn: `HOST` mặc định `127.0.0.1`, `PORT` mặc định `4000`, `WEB_ORIGINS` mặc định `http://localhost:3000`. Backend dùng `DATABASE_URL`; Prisma CLI dùng `DIRECT_URL` nếu được cấu hình. Không đưa thông tin kết nối hoặc JWT secret vào client/Git.

## Kiểm tra và build

```bash
npm run format:check --workspace=@dwell/api
npm run lint --workspace=@dwell/api
npm run typecheck --workspace=@dwell/api
npm test --workspace=@dwell/api
```

Test runner là `node:test`, dùng `@nestjs/testing` và output đã biên dịch. `pretest` tự build. Test DB chỉ chạy khi có `TEST_DATABASE_URL` trỏ tới database riêng đã migrate; thiếu biến này thì báo skipped. CI có PostgreSQL service riêng. Không dùng Supabase phát triển đang chứa dữ liệu làm test DB.

```bash
npm run build --workspace=@dwell/api
npm run start --workspace=@dwell/api
```

Build dùng TypeScript compiler để giữ decorator metadata cho DI. `dist/` là output cho build, test và lệnh vận hành; `npm run dev` dùng `tsconfig.dev.json` để ghi riêng vào `dist-dev/`. Vì vậy chạy build hoặc lệnh bootstrap Admin không xóa output mà tiến trình watch đang sử dụng. Import local trong TypeScript dùng đuôi `.js` theo ESM/NodeNext.

## Học theo luồng

1. [Nền API và thuật ngữ](../../docs/backend/01-bootstrap.md).
2. [Đăng ký và mô hình dữ liệu](../../docs/backend/02-registration.md).
3. [Đăng nhập, phiên và thử Swagger](../../docs/backend/03-login-and-sessions.md).

4. [Phân quyền thật và khởi tạo Admin đầu tiên](../../docs/backend/04-role-management.md).

5. [Quản lý người dùng: đối chiếu giao diện, API và DB](../../docs/backend/05-user-management.md).

6. [Đo và tối ưu hiệu năng đọc](../../docs/backend/06-performance.md).

7. [Quên mật khẩu qua email, thử miễn phí và cấu hình Gmail](../../docs/backend/07-password-reset.md).
