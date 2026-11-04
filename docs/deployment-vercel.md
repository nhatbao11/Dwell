# CI/CD Web, NestJS API và Vercel

Pipeline tại [`.github/workflows/web.yml`](../.github/workflows/web.yml) kiểm tra
Web, gọi workflow API dùng lại tại [api.yml](../.github/workflows/api.yml), rồi
triển khai `apps/web`. NestJS triển khai thành project Vercel riêng `dwell-api`,
Root Directory `apps/api`, framework `nestjs`. Mobile chưa nằm trong pipeline.

## Luồng chạy

- PR vào `main`, push lên `main` và chạy thủ công: `npm ci`, kiểm tra Prettier,
  ESLint, build `@dwell/types`, sinh route types, kiểm tra TypeScript và build Next.js.
- CI chạy được ngay, không cần Vercel secrets. Không lọc đường dẫn để check
  `Web checks` luôn xuất hiện khi dùng branch protection.
- Khi repository variable `VERCEL_DEPLOY_ENABLED=true`: PR cùng repository tạo
  Preview; push hoặc chạy thủ công trên `main` triển khai Production. Deploy chỉ
  chạy sau khi kiểm tra Web và API thành công.
- Khi `VERCEL_API_DEPLOY_ENABLED=true`, trên `main`: kiểm tra API với PostgreSQL
  tạm → cấu hình project API và secrets → chạy `prisma migrate deploy` → deploy
  NestJS → kiểm tra health và đăng nhập tài khoản không tồn tại (phải trả 401,
  chứng minh kết nối DB hoạt động) → cập nhật `API_BASE_URL` của Web → deploy Web.
  API lỗi thì dừng deploy Web. Migration chỉ áp dụng bản đã commit; không dùng
  `migrate dev`/`db push` trên server. Thay schema khi hệ thống đã online cần giữ
  tương thích với phiên bản đang chạy; deploy mã không tự rollback migration.
- PR từ fork và Dependabot chỉ chạy CI. Không dùng `pull_request_target` để build
  mã PR với secrets.
- CLI build lại với cấu hình và biến môi trường của Vercel, rồi upload bằng
  `vercel deploy --prebuilt`. Build CI độc lập vẫn chạy khi chưa bật CD.
- URL triển khai nằm trong GitHub Actions job summary và GitHub environment.
  Production không hủy deployment đang chạy; Preview mới thay Preview đang chạy
  của cùng PR.

## Thiết lập Vercel một lần

Tạo project `dwell-web` trong tài khoản/team Vercel, cấu hình:

| Thiết lập | Giá trị |
| --- | --- |
| Framework Preset | Next.js |
| Root Directory | `apps/web` |
| Include source files outside of the Root Directory | Bật (để dùng `packages/types`) |
| Node.js Version | `22.x` (khớp `.nvmrc`) |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | Mặc định của Next.js |

CLI luôn chạy tại root monorepo, không `cd apps/web`. Không đặt Root Directory
thành root repository. Vercel phát hiện npm workspaces từ `package.json` và
`package-lock.json` ở root; `@dwell/types` được Next.js transpile trực tiếp.

[`apps/web/vercel.json`](../apps/web/vercel.json) tắt deployment tự động qua Git
integration, để GitHub Actions quyết định thời điểm deploy sau CI. Khi import
repository trên dashboard, Vercel có thể yêu cầu deployment khởi tạo; các lần
deploy qua Git tiếp theo do cấu hình này kiểm soát.

Đăng nhập và liên kết project từ root repository trên máy cá nhân:

```bash
npx vercel@65.9.0 login
npx vercel@65.9.0 link
```

Chọn project đã tạo. Lấy `orgId` và `projectId` từ `.vercel/project.json`.
Thư mục `.vercel` đã được gitignore. Tạo token tại
[Vercel Account Tokens](https://vercel.com/account/tokens).

## Thiết lập GitHub một lần

Trong repository **Settings → Secrets and variables → Actions**, thêm repository
secrets (không đưa giá trị vào code hoặc gửi trong chat):

| Secret | Nguồn |
| --- | --- |
| `VERCEL_TOKEN` | Token Vercel có quyền triển khai project |
| `VERCEL_ORG_ID` | `orgId` trong `.vercel/project.json` |
| `VERCEL_PROJECT_ID` | `projectId` trong `.vercel/project.json` |
| `API_DATABASE_URL` | PostgreSQL cho API, ưu tiên pooler tương thích Prisma |
| `API_DIRECT_URL` | Tùy chọn: direct/session connection cho migration |
| `API_DATABASE_CA_CERT` | Nội dung chứng chỉ PEM khi DB yêu cầu CA riêng |
| `API_JWT_ACCESS_SECRET` | Khóa access JWT riêng, tối thiểu 32 byte |
| `API_JWT_REFRESH_SECRET` | Khóa refresh JWT khác access, tối thiểu 32 byte |

Workflow ưu tiên secret `DWELL` nếu có (token Vercel mới đã cấu hình trong repo),
sau đó mới dùng `VERCEL_TOKEN`. Khi xoay token, cập nhật secret đang được ưu tiên;
không để hai token khác nhau rồi vô tình tiếp tục dùng token cũ.

Bật `VERCEL_API_DEPLOY_ENABLED=true` sau khi điền đủ secrets. Token Vercel phải
có quyền tạo/cấu hình project trong team, không chỉ quyền deploy Web. Script
không sao chép `.env` vào repository; upload từng biến cần thiết dưới dạng
encrypted env. CA được truyền bằng nội dung PEM; không dùng đường dẫn chứng
chỉ trên máy cá nhân. API được mở HTTP công khai để Web/Mobile gọi, endpoint
nghiệp vụ vẫn được bảo vệ bởi JWT/RBAC. Không cấp SMTP credentials cho API online
ở giai đoạn chỉ triển khai đăng ký/đăng nhập.

API cố định Node `22.x`. NestJS 12 dùng ESM, còn `@nestjs/throttler` hiện dùng
CommonJS; runtime Lambda cần `NODE_OPTIONS=--experimental-require-module` để
nạp chúng cùng nhau (xem [NestJS migration guide](https://docs.nestjs.com/migration-guide)).
CI deploy API bằng `--prod --skip-domain`, kiểm tra URL ứng viên trước, rồi mới
`vercel promote` khi health và truy vấn xác thực đạt. Không chuyển domain production
sang bản ứng viên có lỗi runtime. Migration vẫn là bước riêng trước deploy và
phải giữ tương thích với bản đang chạy.

Trong **Settings → Environments**, tạo `preview` và `production`. Có thể giới hạn
`production` cho branch `main` và thêm required reviewers theo nhu cầu của nhóm.
Trong branch protection/ruleset của `main`, yêu cầu check `Web checks` trước khi merge.

Sau khi project và đủ ba secrets đã sẵn sàng, thêm **repository variable**
`VERCEL_DEPLOY_ENABLED` bằng chuỗi `true`. Nếu bật CD mà thiếu secrets, job deploy
sẽ báo rõ tên secret thiếu. Đặt variable thành `false` để chỉ chạy CI.

Push workflow lên GitHub. Mở PR để chạy CI và Preview; merge vào `main` để chạy
CI và Production. Có thể dùng **Actions → Web CI/CD → Run workflow → main** để
triển khai lại. Chạy thủ công trên branch khác chỉ kiểm tra CI.

## Biến môi trường ứng dụng

Web đã nối xác thực qua Nest API. Pipeline Production tự đặt biến **server-only** `API_BASE_URL`
(ví dụ `https://api.ten-mien-cua-ban/api/v1`) trong Vercel Project Settings cho
cả Preview và Production nếu cấu hình thủ công. Preview chưa tự nối tới database
Production; cần API môi trường thử riêng nếu muốn test auth trên Preview.
Nest cần được triển khai riêng và có PostgreSQL/JWT
configuration; Vercel không gọi được `localhost:4000` trên máy cá nhân.
Next Route Handlers chuyển tiếp auth và giữ token trong cookie HttpOnly;
không thêm tiền tố `NEXT_PUBLIC_` vào API_BASE_URL. Các dữ liệu nghiệp vụ còn lại
vẫn là bản mẫu. `vercel pull` lấy cấu hình theo môi trường trước build.
Biến có tiền tố `NEXT_PUBLIC_` được nhúng vào client bundle; không dùng cho secret.

Quên mật khẩu qua email sử dụng hàng đợi BullMQ và Redis (không dùng SIM SMS/OTP).
API trên Vercel chỉ đóng vai trò Producer đẩy yêu cầu đã mã hóa vào hàng đợi Redis
(chỉ cần `MAIL_ENABLED=true` và `REDIS_URL`), còn tiến trình worker chuyên biệt
(`npm run worker:mail --workspace=@dwell/api`) chạy trên máy chủ/máy cá nhân sẽ
kết nối cùng Redis (ví dụ Upstash Redis, tự động bật TLS cho `.upstash.io`) để
lấy job và gửi email qua SMTP.
Cả `dwell-web` (`apps/web/vercel.json`) và `dwell-api` (`apps/api/vercel.json`)
đều được đặt cùng region `fra1` (Frankfurt) cùng khu vực với Supabase Database để
tối ưu tốc độ phản hồi khi đăng nhập/đăng xuất.
Có thể cấu hình biến môi trường trực tiếp trên Vercel Dashboard (script CI sẽ giữ
nguyên `MAIL_ENABLED` đã bật trên Vercel) hoặc qua các GitHub secrets tùy chọn:
- `API_REDIS_URL`: Chuỗi kết nối Cloud Redis (ví dụ Upstash `rediss://default:...@...upstash.io:6379`)
- `API_MAIL_ENABLED`: Đặt `"true"` để bật hàng đợi quên mật khẩu trên API
- `API_SMTP_HOST`, `API_SMTP_PORT`, `API_SMTP_SECURE`, `API_SMTP_USER`, `API_SMTP_PASSWORD`, `API_MAIL_FROM`: Tùy chọn nếu chạy worker trên hạ tầng cloud cùng biến môi trường.

Xem [hướng dẫn email](backend/07-password-reset.md) để cấu hình gửi thư thật.

Nguồn: [NestJS trên Vercel](https://vercel.com/docs/frameworks/backend/nestjs).

## Kiểm tra tại máy

Dùng Node.js 22 và chạy từ root repository:

```bash
nvm use
npm ci
npm run format:check --workspace=@dwell/web
npm run lint --workspace=@dwell/web
npm run build --workspace=@dwell/types
npm exec --workspace=@dwell/web -- next typegen
npm run typecheck --workspace=@dwell/web
npm run build --workspace=@dwell/web
```

Vercel CLI được cố định phiên bản trong workflow. Khi nâng CLI, cập nhật cả lệnh
liên kết ở tài liệu này và kiểm tra lại một deployment Preview.

Tham khảo: [Vercel với GitHub Actions](https://vercel.com/kb/guide/how-can-i-use-github-actions-with-vercel),
[npm workspaces trên Vercel](https://vercel.com/docs/monorepos),
[tắt deployment qua Git](https://vercel.com/docs/project-configuration/git-configuration).
