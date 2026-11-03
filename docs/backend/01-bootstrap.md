# Bài 1: Nền API NestJS của Dwell

## Mục tiêu và phạm vi

Người học đã khởi tạo workspace và cài dependency. Theo yêu cầu tiếp theo, assistant dựng nền chạy được và sửa cấu hình/dependency. Đây là mã để đọc, chạy và tự thực hành, không đồng nghĩa người học đã nắm toàn bộ khái niệm.

Bài này tập trung vào health, cấu hình, validation, error/response envelope, OpenAPI và kiểm thử. Auth và database đã được bổ sung ở bài 02–03. Health hiện chỉ kiểm tra HTTP liveness; không cần service riêng để trả một giá trị cố định.

## Đọc code theo thứ tự

1. `apps/api/package.json`: hiểu `dev`, `build`, `start`, `pretest`, `test`; dependencies so với devDependencies.
2. `tsconfig.json`: strict, target ES2023, NodeNext, src → dist và decorator metadata.
3. `src/main.ts`: bootstrap đọc cấu hình, tạo Nest app, cấu hình HTTP, mở cổng.
4. `src/app.module.ts`: root module nhập HealthModule, đăng ký global interceptor/filter qua DI.
5. `health.module.ts`: đăng ký controller của module.
6. `health.controller.ts`: GET health trả trạng thái cố định; Swagger mô tả response envelope.
7. `modules/auth/auth.service.ts`: xem provider/service có nghiệp vụ thật và constructor injection ở bài 02.
8. `response.interceptor.ts`: kết quả được bọc sau controller.
9. `http-exception.filter.ts`: lỗi HTTP được chuẩn hóa, lỗi hệ thống che chi tiết với client.
10. `tests/`: test độc lập hàm env khác test đường HTTP thực tế.

```mermaid
sequenceDiagram
  participant C as curl / Web / Mobile
  participant N as Nest HTTP adapter
  participant H as HealthController
  C->>N: GET /api/v1/health
  N->>H: Dispatch route
  H-->>N: Controller result
  Note over N: ResponseInterceptor thêm success và data
  N-->>C: HTTP 200 và JSON
```

## Từ khóa và mức độ đã thực hành

| Từ khóa                            | Khái niệm                                                     | Dấu vết trong mã / giới hạn                                                      |
| ---------------------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Monorepo / workspace               | Nhiều package trong một repository                            | `@dwell/api`, script gốc `dev:api`                                               |
| Runtime / version pinning          | Môi trường thực thi và chọn phiên bản có thể tái lập          | Node 22.23.4 trong `.nvmrc`; lockfile cố định cây dependency                     |
| ESM / module resolution            | Cơ chế import/export và tìm module                            | `type: module`, `NodeNext`, import local `.js`                                   |
| Compiler / build                   | Biến TypeScript thành JavaScript                              | `nest build` dùng tsc, output dist; metadata cần cho Nest DI                     |
| Bootstrap / entry point            | Quá trình khởi động ứng dụng                                  | `main.ts`                                                                        |
| Module                             | Nhóm thành phần liên quan và cấu hình liên kết                | AppModule, HealthModule                                                          |
| Controller / routing / endpoint    | Ánh xạ HTTP method và path tới hàm xử lý                      | GET /api/v1/health                                                               |
| Provider / service                 | Thành phần do container quản lý                               | AuthService có @Injectable                                                     |
| Dependency injection — DI          | Container cung cấp dependency thay vì tự new trong controller | AuthService nhận PrismaService và PasswordService qua constructor                          |
| HTTP status / JSON                 | Mã kết quả và dạng dữ liệu trao đổi                           | 200, 400, 404, 500 và JSON envelopes                                             |
| REST API                           | Thiết kế giao tiếp tài nguyên qua HTTP                        | Mới có endpoint HTTP độc lập; health một mình chưa thể hiện đầy đủ thiết kế REST |
| DTO / validation / pipe            | Hợp đồng dữ liệu và kiểm tra đầu vào lúc chạy                 | Global ValidationPipe, test-only DTO kiểm body; health DTO hiện mô tả đầu ra     |
| Interceptor                        | Can thiệp luồng xử lý trước/sau handler                       | Bọc kết quả thành success/data                                                   |
| Exception filter                   | Chuẩn hóa cách trả lỗi                                        | Lỗi không lộ stack hay thông điệp nội bộ                                         |
| Environment validation / fail fast | Kiểm cấu hình khi startup, sai thì dừng                       | PORT và WEB_ORIGINS được kiểm tra                                                |
| CORS                               | Chính sách trình duyệt với truy cập khác origin               | Allowlist origin; không thay kiểm quyền server                                   |
| OpenAPI / Swagger                  | Hợp đồng API máy đọc và giao diện thử API                     | /api/docs-json và /api/docs                                                      |
| Unit test                          | Kiểm một đơn vị logic độc lập                                 | environment.test.mjs không tạo server                                            |
| Integration test                   | Kiểm nhiều thành phần hoạt động cùng nhau                     | api.test.mjs chạy HTTP qua Nest, DI, pipe, interceptor và filter                 |
| Test runner / npm lifecycle        | Công cụ chạy test và hook quanh npm script                    | node:test; pretest build trước test                                              |
| Liveness / readiness               | Còn phản hồi so với sẵn sàng phục vụ phụ thuộc                | Hiện chỉ có liveness, chưa kiểm DB                                               |
| Authentication / authorization     | Xác thực danh tính / kiểm quyền thao tác                      | Đã triển khai ở bài 02–03; không thuộc nội dung chính bài này                      |

## Bài tập người học tự làm

Không sửa cùng lúc tất cả file. Mỗi bài thay đổi nhỏ, chạy lại kiểm tra rồi giải thích:

1. Chạy server, gọi health bằng curl. Chỉ ra status code, content-type và body.
2. Gọi `/health` và `/api/v1/missing`. Giải thích vì sao không ra response health, và file nào quyết định error envelope.
3. Đọc constructor của AuthService và cấu hình AuthModule: Nest tìm PrismaService và PasswordService từ đâu? Vì sao HealthController không cần service riêng?
4. Đổi PORT trong `.env` sang giá trị không hợp lệ. Quan sát fail fast và sửa lại.
5. Đọc test validation: vì sao trường role thừa bị từ chối thay vì được chấp nhận? Whitelist và forbidNonWhitelisted khác nhau thế nào?
6. Giải thích vì sao thêm `success` trong controller sẽ tạo envelope lồng nhau. Dữ liệu controller trả nên ở mức nào?
7. Giải thích vì sao CORS không chặn curl/Mobile như cơ chế authentication.

## Hoàn thành bài học khi nào?

Server chạy và tests pass là kết quả kỹ thuật. Người học nắm bài khi tự giải thích được đường request, phân biệt controller/service/module, phân biệt unit/integration test và xác định đúng chỗ cần sửa khi đổi hành vi.

Đọc tiếp bài 02–03 để tìm hiểu auth contract, model tài khoản, migration, hash password, login, session/token và kiểm quyền.
