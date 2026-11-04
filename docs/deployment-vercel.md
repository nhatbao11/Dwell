# CI/CD Web và Vercel

Pipeline tại [`.github/workflows/web.yml`](../.github/workflows/web.yml) triển khai
`apps/web`. API và Mobile chưa có ứng dụng chạy được nên chưa nằm trong pipeline.

## Luồng chạy

- PR vào `main`, push lên `main` và chạy thủ công: `npm ci`, kiểm tra Prettier,
  ESLint, build `@dwell/types`, sinh route types, kiểm tra TypeScript và build Next.js.
- CI chạy được ngay, không cần Vercel secrets. Không lọc đường dẫn để check
  `Web checks` luôn xuất hiện khi dùng branch protection.
- Khi repository variable `VERCEL_DEPLOY_ENABLED=true`: PR cùng repository tạo
  Preview; push hoặc chạy thủ công trên `main` triển khai Production. Deploy chỉ
  chạy sau khi job `Web checks` thành công.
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

Web đã nối xác thực qua Nest API. Khai báo biến **server-only** `API_BASE_URL`
(ví dụ `https://api.ten-mien-cua-ban/api/v1`) trong Vercel Project Settings cho
cả Preview và Production. Nest cần được triển khai riêng và có PostgreSQL/JWT
configuration; Vercel không gọi được `localhost:4000` trên máy cá nhân.
Next Route Handlers chuyển tiếp auth và giữ token trong cookie HttpOnly;
không thêm tiền tố `NEXT_PUBLIC_` vào API_BASE_URL. Các dữ liệu nghiệp vụ còn lại
vẫn là bản mẫu. `vercel pull` lấy cấu hình theo môi trường trước build.
Biến có tiền tố `NEXT_PUBLIC_` được nhúng vào client bundle; không dùng cho secret.

Quên mật khẩu qua email cần **API và mail worker được triển khai riêng** cùng
Redis có thể truy cập từ hai tiến trình. Chạy worker bằng
`npm run worker:mail --workspace=@dwell/api`; API và worker phải có cùng DB,
JWT secrets, Redis và cấu hình SMTP. Đặt `PASSWORD_RESET_WEB_ORIGIN` thành
origin HTTPS của Web đã deploy để liên kết trong thư không trỏ về localhost.
Không dùng Mailpit/Redis localhost trên máy cá nhân cho bản Vercel. Workflow
hiện tại chỉ deploy Web, không tự deploy Nest, Redis hoặc worker. Xem
[hướng dẫn email](backend/07-password-reset.md) để cấu hình gửi thư thật.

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
