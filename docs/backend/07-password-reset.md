# Quên mật khẩu qua email

Luồng đã triển khai: trang Đăng nhập → Quên mật khẩu → nhập email → API đưa yêu cầu vào BullMQ/Redis → worker gửi mail qua SMTP → mở liên kết → đặt mật khẩu mới → đăng nhập lại. Link hết hạn sau 15 phút, chỉ dùng một lần. Không gửi mật khẩu cũ vì hệ thống chỉ lưu password hash.

## Thử miễn phí ngay trên máy

Đã thêm cấu hình **Mailpit local** vào `apps/api/.env` nếu các biến mail chưa tồn tại; không thay JWT/database credentials. Mailpit là hộp thư thử, không gửi email ra Internet. Nhập email tài khoản Dwell của bạn rồi xem mail tại http://localhost:8025 dù địa chỉ nhập là Gmail; thư chỉ xuất hiện trong Mailpit ở cấu hình hiện tại.

Từ thư mục gốc:

```bash
docker compose -f compose.mail.yml up -d
npm run dev --workspace=@dwell/api
```

Ở terminal khác:

```bash
npm run worker:mail --workspace=@dwell/api
```

Web đang dùng http://localhost:3100. Nếu đổi cổng Web, cập nhật `PASSWORD_RESET_WEB_ORIGIN` cho cả API và worker rồi khởi động lại. Mở Web → Đăng nhập → Quên mật khẩu, nhập **email của tài khoản đã đăng ký**. Nếu chưa đăng ký, giao diện báo lỗi và không gửi mail. Mở http://localhost:8025, chọn email “Đặt lại mật khẩu Dwell”, bấm nút đặt mật khẩu mới. Dùng tối thiểu 15 ký tự, xác nhận lại rồi đăng nhập bằng mật khẩu mới.

Worker là tiến trình riêng, phải chạy cùng API. Đóng worker thì yêu cầu vẫn có thể được tiếp nhận vào Redis nhưng chưa gửi mail; khi worker chạy lại, job chưa hết hạn được xử lý. Mã hash mật khẩu cũ không bị đổi chỉ vì có yêu cầu quên mật khẩu.

Compose chỉ bind Redis/SMTP/hộp thư vào `127.0.0.1`. Không đưa Mailpit hoặc Redis local không mật khẩu lên Internet. Redis dùng AOF và noeviction để giữ job. Lệnh dừng (giữ dữ liệu queue):

```bash
docker compose -f compose.mail.yml down
```

## Miễn phí được bao nhiêu?

- **Mailpit local**: không tính phí theo lượt gửi, nhưng chỉ nhận trên máy, không gửi tới Gmail thật.
- **Gmail cá nhân**: không mất phí SMTP riêng khi dùng tài khoản miễn phí; Google nêu ngưỡng hơn 500 email/ngày có thể bị chặn gửi. Đây là giới hạn chung của tài khoản, không phải cam kết được gửi đủ 500 email tự động; chống spam hoặc địa chỉ không hợp lệ có thể khiến bị hạn chế sớm hơn. Phù hợp thử ít email trước.
- **Resend Free**: 3.000 email/tháng, tối đa 100 email/ngày. Muốn gửi tới người dùng thật cần xác minh tên miền gửi; chi phí sở hữu tên miền không thuộc hạn mức miễn phí. Có thể dùng SMTP với mã nguồn hiện tại.

Nguồn hạn mức (kiểm tra 04/11/2026): [Google Gmail](https://support.google.com/mail/answer/22839), [Resend pricing](https://resend.com/pricing), [Resend quotas](https://resend.com/docs/knowledge-base/account-quotas-and-limits).

## Nhận vào Gmail thật để thử

Không cần sửa mã nguồn. Dùng một tài khoản Gmail dành cho gửi mail phát triển:

1. Bật **Xác minh 2 bước** trong tài khoản Google gửi mail.
2. Tạo **Mật khẩu ứng dụng** tại https://myaccount.google.com/apppasswords. Đây không phải mật khẩu Gmail thông thường; không gửi vào chat, không commit.
3. Sửa các biến sau trong `apps/api/.env`:

```dotenv
MAIL_ENABLED=true
REDIS_URL=redis://127.0.0.1:6380/0
PASSWORD_RESET_WEB_ORIGIN=http://localhost:3100
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=email-gui-cua-ban@gmail.com
SMTP_PASSWORD=mat-khau-ung-dung-16-ky-tu
MAIL_FROM=Dwell <email-gui-cua-ban@gmail.com>
```

4. Khởi động lại **API và worker** để cùng đọc cấu hình mới. Redis vẫn cần chạy; Mailpit không cần cho Gmail thật. Từ thư mục gốc, chạy ở hai terminal:

```bash
npm run dev --workspace=@dwell/api
```

```bash
npm run worker:mail --workspace=@dwell/api
```

Nếu đã có tiến trình chạy, dừng bằng Ctrl+C trong terminal đó trước khi chạy lại. Không chạy hai API cùng cổng.
5. Thử Quên mật khẩu bằng email của tài khoản Dwell đã đăng ký, kiểm tra hộp thư thật và Spam.

Google yêu cầu bật 2-Step Verification để dùng App Password; một số tài khoản tổ chức, Advanced Protection hoặc cấu hình chỉ dùng security key không có lựa chọn này. App Password có thể bị thu hồi khi đổi mật khẩu Google. Gmail cá nhân phù hợp thử nghiệm nhỏ; khi triển khai dịch vụ nên dùng SMTP transactional với tên miền đã xác minh, SPF/DKIM và giới hạn gửi phù hợp. Không bật “less secure apps” hoặc tắt kiểm tra TLS.

Địa chỉ thương hiệu mong muốn là `Dwell <no-reply@dwell.support>`. Chỉ đặt
`MAIL_FROM` không tạo ra hộp thư hoặc quyền gửi từ tên miền này. Cần quản lý
tên miền `dwell.support` và cấu hình địa chỉ gửi hợp lệ với nhà cung cấp email
(ví dụ Google Workspace hoặc dịch vụ SMTP xác minh tên miền). Gmail cá nhân
có thể vẫn hiển thị địa chỉ Gmail gốc; xem [hướng dẫn Send mail as của Google](https://support.google.com/mail/answer/22370).

Mẫu email (`reset-mail.template.ts`) được thiết kế **tối giản**, không dùng logo hay tệp đính kèm, không có phần chân trang dư thừa, sử dụng hai tông màu thương hiệu của Dwell là **Xanh Navy (`#193158`)** và **Vàng Gold (`#fdcb27`)**. Hệ thống chỉ khôi phục mật khẩu qua email và **không sử dụng SIM SMS/OTP**.
Worker không tự tải lại mã/cấu hình: phải khởi động lại (`Ctrl+C` rồi chạy lại `npm run worker:mail --workspace=@dwell/api`) sau khi thay đổi.

## Cấu hình

`MAIL_ENABLED=false` mặc định trong `.env.example`: không kết nối Redis/SMTP chỉ vì khởi động API. Khi bật `MAIL_ENABLED=true`:
- **Trên API (Producer - ví dụ Vercel `dwell-api`):** chỉ bắt buộc kiểm tra `REDIS_URL` hợp lệ (`redis://` hoặc `rediss://`; tự động bật TLS với các host `.upstash.io` và bật `enableOfflineQueue: true` để đợi bắt tay TLS). Không bắt buộc khai báo biến `SMTP_*` trên Vercel nếu Worker chạy ở máy/server riêng.
- **Trên Worker (`npm run worker:mail --workspace=@dwell/api`):** hàm `assertSmtpReady()` kiểm tra đầy đủ `PASSWORD_RESET_WEB_ORIGIN`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` và `MAIL_FROM` trước khi lắng nghe queue.
- `SMTP_SECURE=true` thường dùng cổng 465; cổng 587 dùng `false` + bắt buộc STARTTLS với SMTP ngoài máy. Không cho client chọn redirect URL/SMTP server; liên kết luôn dùng `PASSWORD_RESET_WEB_ORIGIN` đã cấu hình trên Worker.

Sử dụng SMTP khác: đổi host/port/user/password/from theo nhà cung cấp. Ở production dùng HTTPS cho Web và Redis có xác thực/TLS (như Upstash Redis). Cả API và worker phải dùng cùng `REDIS_URL`, `DATABASE_URL` và `JWT_REFRESH_SECRET` (dùng để mã hóa/giải mã AES-256-GCM cho payload trong Redis).

## API cho Web và Mobile

| Method | Endpoint sau `/api/v1` | Body | Kết quả |
| --- | --- | --- | --- |
| POST | `/auth/forgot-password` | `{ "email": "..." }` | 202 nếu email hợp lệ; 404 EMAIL_NOT_FOUND nếu chưa đăng ký; không trả token |
| POST | `/auth/reset-password` | `{ "token": "...", "password": "..." }` | 200 `{ reset: true }` |

Có trong Swagger `/api/docs`. Endpoint công khai có rate limit; không cần Bearer token. Rate limit hiện dựa trên IP tại Nest. Khi triển khai reverse proxy cần cấu hình IP tin cậy đúng hạ tầng; không tự tin mọi X-Forwarded-For từ Internet. Web BFF chạy cùng host có thể khiến nhiều người dùng chia sẻ hạn mức IP cho tới khi cấu hình lớp proxy/throttling phù hợp.

- Theo yêu cầu sản phẩm, API kiểm tra email trước khi enqueue: email chưa đăng ký trả 404 `EMAIL_NOT_FOUND` với “Email chưa được đăng ký.”; tài khoản bị khóa trả 400 `ACCOUNT_UNAVAILABLE`, không enqueue. Worker vẫn kiểm tra lại tài khoản trước khi gửi.
- Email hợp lệ trả 202 với “Đã yêu cầu gửi liên kết. Vui lòng kiểm tra email.” Đây là xác nhận vào hàng đợi, không khẳng định SMTP đã gửi thành công. Kết quả chỉ hiện toast một lần.
- Lựa chọn báo email không tồn tại đồng nghĩa endpoint công khai cho biết địa chỉ nào đã đăng ký. Giữ validation và rate limit; nếu sản phẩm muốn ngăn dò tài khoản sau này thì đổi lại phản hồi chung.
- Controller giới hạn 3 request quên mật khẩu/phút và 10 request reset/phút trên IP. Worker giới hạn mỗi tài khoản ít nhất 60 giây giữa hai yêu cầu tạo link và tối đa 3 link/giờ, áp dụng cả khi có nhiều API/worker.
- Job có retry 3 lần với exponential backoff. Nếu SMTP từ chối hoặc không kết nối được, job thất bại, worker ghi cảnh báo tổng quát; không in nội dung mail hoặc token. SMTP nhận mail không bảo đảm thư vào Inbox; có thể bị Spam hoặc bounce sau đó. Link retry giữ cùng token thay vì cấp token khác.
- Không tự đăng nhập sau reset. Token reset còn lại và mọi session/refresh token cũ của người dùng bị vô hiệu hóa trong cùng transaction với đổi mật khẩu.
- Login kiểm tra lại password hash dưới khóa hàng user: tránh trường hợp mật khẩu cũ đã được kiểm tra trước khi reset nhưng tạo session sau reset.

## Dữ liệu và bảo mật

Migration `202611040005_password_reset` thêm `dwell.password_resets`: `id`, `user_id`, `token_hash`, `expires_at`, `used_at`, `sent_at`, `created_at`. FK cascade theo tài khoản; unique token hash, index theo user/ngày; bật RLS, không cấp quyền anon/authenticated/PUBLIC đọc bảng.

Token dùng randomBytes(32), 256 bit, dạng base64url 43 ký tự. PostgreSQL chỉ lưu SHA-256(token); Redis lưu payload email/token được mã hóa AES-256-GCM. Khóa queue được dẫn xuất domain-separated từ refresh JWT secret; đổi secret này làm các job cũ không giải mã được, cần gửi yêu cầu mới. Không lưu reset token vào localStorage/sessionStorage hoặc log. Không dùng JWT access token để đặt lại mật khẩu.

Link dạng `/reset-password#token=...`: fragment chỉ tới trình duyệt, không tới server access log. Web đọc vào bộ nhớ rồi xóa fragment khỏi thanh địa chỉ; metadata no-referrer/noindex. F5 sau khi đã xóa fragment cần mở lại link từ email. Việc mở link hoặc mail scanner GET không tiêu thụ token; chỉ POST với mật khẩu hợp lệ mới dùng token.

Khóa user + conditional update token giúp hai lần reset đồng thời chỉ một lần thành công. Khóa tài khoản vẫn chặn reset; email reset không mở khóa tài khoản và không xác minh số điện thoại. Chưa có chức năng đổi email; khi bổ sung phải vô hiệu hóa các link cũ trong cùng transaction.

Record hết hạn không còn dùng được dù chưa dọn. Production cần job retention xóa reset records cũ theo chính sách; chưa tự xóa lịch sử ở đợt này. Redis queue retention đã giới hạn tuổi/số job. Khoảng nhỏ giữa ghi DB token và gửi SMTP có thể retry gửi trùng cùng link nếu SMTP đã nhận nhưng worker chưa ghi sent_at; đây là at-least-once delivery, token vẫn chỉ dùng một lần.

## Thông báo giao diện

Kết quả thao tác đăng ký, đăng nhập, đăng xuất, yêu cầu reset và đổi mật khẩu chỉ hiện **toast góc phải**. Không lặp lại kết quả bằng Alert trong form. Lỗi theo trường vẫn hiện dưới trường để sửa đúng chỗ; trạng thái trang/link thiếu và hướng dẫn sử dụng không phải thông báo kết quả thao tác.

## Kiến thức liên quan

- **Password recovery** khác gửi lại mật khẩu; cần chứng minh quyền truy cập hộp thư.
- **Opaque token**, entropy, hashing và expiry: tạo credential tạm đủ khó đoán, lưu hash, hết hạn ngắn.
- **Replay protection / single-use token**: dùng lại link không đổi được mật khẩu.
- **Account enumeration**: hiểu đánh đổi giữa thông báo email chưa đăng ký rõ ràng và tránh tiết lộ danh sách tài khoản.
- **Asynchronous job queue**, producer, consumer/worker, retry/backoff, at-least-once delivery.
- **SMTP**, TLS, App Password và transactional email.
- **Database transaction**, row lock và concurrency: đổi mật khẩu, tiêu thụ token, thu hồi phiên là một nghiệp vụ nguyên tử.
- **Unit/E2E testing**: kiểm tra token, gửi qua hàng đợi, hết hạn, gọi đồng thời và phiên cũ.

Nguồn chính thức: [NestJS Queues](https://docs.nestjs.com/techniques/queues), [BullMQ Connections](https://docs.bullmq.io/guide/connections), [Nodemailer SMTP](https://nodemailer.com/smtp), [Google App Password](https://support.google.com/accounts/answer/185833), [Mailpit Docker](https://mailpit.axllent.org/docs/install/docker/), [OWASP Forgot Password](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html).
