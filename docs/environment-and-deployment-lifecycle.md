# QUY TRÌNH QUẢN LÝ MÔI TRƯỜNG & PHÁT TRIỂN (LOCAL - STAGING - PRODUCTION)

Tài liệu này định nghĩa tiêu chuẩn vận hành, quản lý biến môi trường (`.env`), và quy trình Git Flow cho dự án Dwell nhằm đảm bảo **Dev/Prod Parity** (Code chạy ở Local thế nào thì Staging và Production chạy y hệt như vậy).

---

## 1. NGUYÊN TẮC CỐT LÕI
1. **Codebase duy nhất:** Không hardcode logic phân nhánh môi trường trong mã nguồn nghiệp vụ (`if (isLocal) ...`). Khác biệt giữa các môi trường chỉ được định nghĩa qua biến môi trường (`Environment Variables`).
2. **Cô lập dữ liệu hoàn toàn (100% Data Isolation):**
   - **Local:** Dùng PostgreSQL + PostGIS và Redis chạy trong Docker máy cá nhân.
   - **Staging:** Dùng Database Staging riêng (`dwell_staging`), bucket Cloudflare R2 riêng (`dwell-media-staging`).
   - **Production:** Database Production (`dwell_prod`), bucket Cloudflare R2 (`dwell-media-prod`). Tuyệt đối không dùng chung database hoặc storage giữa các môi trường.
3. **Bảo mật biến môi trường:**
   - Không commit bất kỳ file `.env` chứa secret/password thật lên Git.
   - File `.gitignore` luôn chặn `**/.env` và `**/.env.*` (ngoại trừ các file `.example`).

---

## 2. QUẢN LÝ CÁC BỘ BIẾN MÔI TRƯỜNG

Mỗi package (`api`, `web`) được trang bị sẵn 3 file mẫu tương ứng với 3 môi trường:

### Backend (`apps/api`)
- `apps/api/.env.local.example`: Mẫu cho máy cá nhân (chạy cùng Docker Mailpit, Redis, Postgres local). Khi bắt đầu, copy file này thành `apps/api/.env`.
- `apps/api/.env.staging.example`: Mẫu cấu hình cho máy chủ Staging (Domain `staging.dwell.vn`, Resend SMTP, R2 Staging bucket).
- `apps/api/.env.production.example`: Mẫu cấu hình cho máy chủ Production chính thức.

### Frontend (`apps/web`)
- `apps/web/.env.local.example`: Trỏ API về `http://127.0.0.1:4000/api/v1`.
- `apps/web/.env.staging.example`: Trỏ API về `https://api-staging.dwell.vn/api/v1`.
- `apps/web/.env.production.example`: Trỏ API về `https://api.dwell.vn/api/v1`.

---

## 3. QUY TRÌNH PHÁT TRIỂN & PHÁT HÀNH (GIT WORKFLOW)

```
[feature/xyz]  ──(PR)──>  [staging]  ──(Release PR)──>  [production]
  (Local Dev)             (Staging Server)              (Live Production)
```

### Bước 1: Phát triển tại Local (`feature/...`)
1. Tạo branch mới từ nhánh `staging`:
   ```bash
   git checkout staging
   git pull origin staging
   git checkout -b feat/ten-tinh-nang
   ```
2. Khởi động hạ tầng Docker nhẹ:
   ```bash
   npm run docker:infra
   ```
3. Chạy dev hot-reload:
   ```bash
   npm run dev:api
   npm run dev:web
   ```
4. Kiểm tra trước khi tạo commit (chạy lint, typecheck, format):
   ```bash
   npm run lint:all && npm run typecheck --workspaces --if-present
   ```

### Bước 2: Đẩy lên Staging để nghiệm thu (`staging`)
1. Tạo Pull Request từ branch `feat/...` vào nhánh `staging`.
2. GitHub Actions CI sẽ tự động kích hoạt kiểm tra Lint, TypeScript, Database Migration và Unit Test.
3. Khi merge vào `staging`, hệ thống CD tự động deploy lên môi trường Staging (`staging.dwell.vn`).
4. Tester / QA / Product Owner thực hiện kiểm thử trên dữ liệu thực tế tại Staging.

### Bước 3: Phát hành Production (`production`)
1. Khi phiên bản trên `staging` đạt độ ổn định 100%, tạo Release PR từ `staging` vào `production`.
2. Chỉ khi code được duyệt và merge vào `production`, hệ thống mới deploy lên `dwell.vn`.
3. Prisma Migration trên Production sẽ chạy tự động thông qua `npx prisma migrate deploy` trong container API trước khi ứng dụng khởi động.

---

## 4. CÁC LỆNH DOCKER THƯỜNG DÙNG

- `npm run docker:infra`: Bật hạ tầng phụ trợ nhẹ (PostgreSQL, Redis, Mailpit) để lập trình code local.
- `npm run docker:full`: Bật toàn bộ 7 dịch vụ (PostgreSQL, Redis, Mailpit, API, Worker Media, Worker Mail, Web) để test đóng gói production ở local.
- `npm run docker:down`: Tắt toàn bộ container Dwell để giải phóng RAM.
- `http://localhost:8025`: Mở hộp thư Mailpit để kiểm tra email quên mật khẩu / thông báo khi test local.
