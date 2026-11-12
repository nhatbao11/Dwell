# Chạy các tính năng hiện có trên production

Tài liệu đối chiếu code và workflow ngày 12/11/2026. Merge vào `staging` chưa phát hành lên production. Các màn còn bản mẫu hoặc nghiệp vụ chưa triển khai không thể trở thành tính năng thật chỉ bằng cấu hình môi trường.

## Luồng phát hành đang có

- Nhánh tính năng → PR → `staging`: workflow chạy kiểm tra Web/API; PR cùng repository có thể có Web Preview nếu bật `VERCEL_DEPLOY_ENABLED`.
- Push `staging` hiện chỉ chạy CI, chưa có job deploy `staging.dwell.vn`. Mô tả deploy staging tự động trong tài liệu lifecycle là mục tiêu, chưa khớp workflow hiện hành.
- Khi sẵn sàng phát hành, mở release PR `staging` → `production`. Merge production kích hoạt API migration/deploy/health check rồi Web deploy nếu hai repository variables `VERCEL_API_DEPLOY_ENABLED` và `VERCEL_DEPLOY_ENABLED` là `true`.
- Pipeline hiện không build/deploy hai worker. Cần vận hành chúng riêng và cập nhật cùng commit với API.
- Workflow dùng `API_*` GitHub secrets để đồng bộ cấu hình API lên Vercel. Có thể kiểm tra tên secrets bằng `gh secret list`; có tên không chứng minh giá trị, kết nối hay quyền truy cập đã đúng.

## Hạ tầng và cấu hình

| Thành phần | Điều kiện để chạy                                                                                                                                                                                                                       |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web        | Node 22; `API_BASE_URL=https://<api-host>/api/v1`; `RENTALS_DATA_SOURCE=api`; `NEXT_PUBLIC_API_WS_URL=https://<socket-host>` được đặt trước build, không có `/api/v1` hoặc `/communications`                                            |
| Nest API   | PostgreSQL/PostGIS; hai JWT secret khác nhau, tối thiểu 32 byte; `WEB_ORIGINS` chứa chính xác origin Web; HTTPS cho REST và WebSocket                                                                                                   |
| Database   | Chạy toàn bộ migration bằng `npm run db:migrate --workspace=@dwell/api`, dùng `DIRECT_URL` nếu cần kết nối riêng để migrate; backup trước release, kiểm tra PostGIS và index không gian                                                 |
| Redis      | URL TCP `redis://` hoặc `rediss://`, không phải REST URL; API và worker dùng cùng queue/database trong cùng môi trường; tách staging/production                                                                                         |
| Email      | API và mail worker bật `MAIL_ENABLED=true`, dùng cùng `REDIS_URL` và `JWT_REFRESH_SECRET`; worker có `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM`, `PASSWORD_RESET_WEB_ORIGIN=https://<web-host>` |
| Media      | API và media worker bật `MEDIA_ENABLED=true`, dùng cùng DB/Redis và các biến `R2_*`; public origin HTTPS; media worker có FFmpeg/FFprobe và Sharp                                                                                       |
| Định vị    | `PHOTON_BASE_URL` truy cập được từ API; với tải production cần xác nhận năng lực/quota của endpoint geocoding đang dùng                                                                                                                 |

Đặt cùng `PROXY_SHARED_SECRET` trên Web và API để BFF ký đúng IP người dùng cho rate limit; nếu thiếu/sai, nhiều người có thể bị tính chung theo IP proxy. Script Vercel hiện tự tạo và đồng bộ biến này từ access secret. Với hosting tự quản lý, inject cùng giá trị vào hai dịch vụ, không dùng biến `NEXT_PUBLIC_*` cho secret.

Giữ API, Web và DB gần nhau để hạn chế độ trễ. Redis cho BullMQ cần cấu hình giữ dữ liệu queue; hướng dẫn chính thức khuyến nghị `maxmemory-policy=noeviction`: [BullMQ production](https://docs.bullmq.io/guide/going-to-production).

### Chat realtime

`NEXT_PUBLIC_API_WS_URL` mặc định trong code là localhost, nên bắt buộc đặt lại khi build production. Namespace là `/communications`, đường transport mặc định `/socket.io/`, client dùng `transports: ['websocket']`. Reverse proxy phải chuyển tiếp WebSocket upgrade và cho phép origin Web.

Gateway hiện dùng Socket.IO adapter bộ nhớ. Nếu nhiều API instance hoặc deployment chồng lấn, kết nối của hai người có thể nằm khác instance; REST ghi thành công không bảo đảm bên kia nhận sự kiện. Trước khi scale cần thêm adapter/pub-sub dùng chung và kiểm thử tải lại dữ liệu khi reconnect. Khi giữ kiến trúc hiện tại, một API instance chạy lâu dài là phương án ít thay đổi nhất; Web có thể ở Vercel, còn API và worker ở container/VPS.

Nếu chuyển API sang container/VPS, đặt `VERCEL_API_DEPLOY_ENABLED=false`, tự quản lý migration/release của API và cấu hình `API_BASE_URL`/`NEXT_PUBLIC_API_WS_URL` của Web về host đó. Nếu vẫn bật job API Vercel, bước `connect-web` sẽ ghi đè REST URL của Web về API Vercel ở mỗi lần release. Không thay cờ triển khai trước khi API thay thế đã sẵn sàng.

Vercel hiện hỗ trợ WebSocket/Socket.IO. Tài liệu cũng yêu cầu xử lý reconnect khi function hết thời lượng và chia sẻ trạng thái giữa các instance. Repo chưa kiểm chứng đầy đủ đường Socket.IO trên deployment Vercel thực tế, nên health check REST đạt chưa đủ kết luận realtime đạt: [Vercel WebSockets](https://vercel.com/docs/functions/websockets).

### Hai worker bắt buộc

Sau khi build API, chạy dưới process supervisor/container có tự restart:

```bash
# Chạy trong apps/api để dotenv dùng đúng file cấu hình nếu không inject env.
node dist/main.js
node dist/commands/mail-worker.cli.js
node dist/commands/media-worker.cli.js
```

Ba lệnh là ba tiến trình riêng; cấu hình `HOST=0.0.0.0` và `PORT` theo hosting cho API. Có thể dùng npm scripts `start`, `worker:mail`, `worker:media` từ workspace tương ứng. `apps/api/Dockerfile.media` đã cài FFmpeg; hai worker cần lấy cùng phiên bản source với API. Không có mail worker thì yêu cầu đặt lại mật khẩu nằm trong queue. Không có media worker thì tin có thể kẹt processing và không vào hàng chờ duyệt.

### R2 và email

- Đặt đủ `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_ORIGIN`; giữ credentials ở API/worker.
- Chạy `npm run r2:setup --workspace=@dwell/api` bằng cấu hình đúng bucket và origin production. Lệnh cấu hình CORS upload/read và dọn nguồn tạm `staging/v2/`; file đã xử lý trong `media/` được giữ lại. Không chạy bằng env local trỏ nhầm production.
- Bật public media domain và HTTPS, kiểm tra tải ảnh/video cùng Range requests. Nếu dùng Next Image optimizer, thêm hostname media vào `images.remotePatterns`; cấu hình hiện chỉ cho `**.r2.dev`, các ảnh `unoptimized` không đi qua optimizer.
- SMTP phải dùng domain gửi đã xác minh; cấu hình SPF/DKIM theo nhà cung cấp. Link đặt lại mật khẩu trỏ đúng Web production. Không dùng Mailpit/localhost trên cloud.

## Database và admin trong bản này

Hai migration mới cần có: `202611120001_service_packages` và `202611120002_finance_and_search_logs`. Không dùng `prisma migrate dev` hoặc `db push` trên production.

Services/Finance hiện còn chạy DDL `CREATE ... IF NOT EXISTS` / `ALTER ...` lúc khởi tạo request; Finance thực hiện ngay cả khi migration đã chạy. Vì vậy runtime role thiếu quyền DDL có thể làm dịch vụ/tài chính/ghi log không chạy. Trước khi áp dụng runtime role chỉ có DML, cần bỏ cơ chế DDL theo request và chuyển hoàn toàn sang release migration.

Catalog gói mặc định được tạo khi bảng rỗng; có gói đang active với giá/nội dung mặc định. Admin cần kiểm tra và dừng các gói chưa được phê duyệt trước khi giới thiệu tới khách hàng.

Đăng ký tài khoản admin đầu tiên, rồi dùng lệnh trên đúng DB production:

```bash
npm run admin:bootstrap --workspace=@dwell/api -- --email <email-da-dang-ky>
```

Lệnh chỉ cấp admin đầu tiên; quản lý tài khoản tiếp theo qua phân quyền hiện có.

## Những phần không thể hoàn tất chỉ bằng env

- Tài chính hiện ghi nhận/đối soát giao dịch nội bộ; chưa có luồng thanh toán online của khách hàng và webhook cổng thanh toán. Trạng thái ghi tay không chứng minh đã thu tiền thật.
- Cấp gói có thể cộng lượt đăng vào `listing_grants`, nhưng thời hạn gói/quyền lợi nổi bật/tư vấn chưa được kết nối đầy đủ với việc tiêu thụ quyền lợi. Không coi gói đã cấu hình là toàn bộ cam kết thương mại đã chạy.
- Một số màn vận hành/CTV, hợp đồng/hóa đơn thuê nhà và nghiệp vụ mở rộng KCN còn là bản mẫu hoặc roadmap. SMTP hiện phục vụ đặt lại mật khẩu, không tự tạo email OTP/SMS/push cho mọi sự kiện.
- Workflow chưa tự triển khai worker, adapter realtime nhiều instance hoặc môi trường staging riêng.

## Kiểm tra sau deploy

1. `/api/v1/health` đạt; đăng ký/đăng nhập/refresh/logout và quyền ADMIN hoạt động.
2. Hai tài khoản trên hai trình duyệt nhắn tin và đề xuất/xác nhận/đổi/hủy lịch; kiểm tra reconnect, logout/khóa tài khoản không tiếp tục nhận dữ liệu.
3. Quên mật khẩu: email thực đến hộp thư, link đúng domain, dùng token một lần và token hết hạn bị từ chối.
4. Chủ nhà upload đủ ảnh/video từ mobile; worker xử lý; admin duyệt; chủ nhà công khai; người thuê tìm/lưu/xem được. Tin ẩn/hết hạn/phòng đã thuê không nhận lịch mới.
5. Tìm địa chỉ/ghim và tìm phòng theo bán kính cho kết quả đúng; kiểm tra media trên public domain.
6. Dịch vụ/tài chính tải và lưu dữ liệu qua API; số lượt thay đổi đúng với thao tác admin; không dùng giao dịch mẫu để xác nhận thanh toán thật.

Chỉ mở release PR sang `production` sau khi nghiệm thu trên môi trường staging riêng. Giữ backup, log API/worker và giám sát queue failed/stalled; rollback code không tự rollback database migration.
