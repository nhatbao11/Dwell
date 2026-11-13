# AWS Lightsail 2 GB: Redis và worker Dwell

Web và NestJS API tiếp tục chạy trên Vercel, PostgreSQL trên Supabase, media trên
Cloudflare R2. Máy AWS chỉ chạy Redis, worker email và worker media. Không chạy
Compose phát triển `docker-compose.yml` trên máy này.

## 1. Chi phí và tài khoản AWS

Giữ nguyên **Free plan** nếu mục tiêu là thử nghiệm bằng credit. Có credit không
chứng minh tài khoản là Free plan: kiểm tra trong Billing. Theo AWS, Free plan
kết thúc khi hết credit hoặc sau sáu tháng, tùy điều kiện đến trước. Không nâng
Paid plan chỉ để vượt một giới hạn dịch vụ; Paid có thể tính tiền vượt credit.

- Billing → Credits: kiểm tra số dư, ngày hết hạn và dịch vụ áp dụng.
- Billing → Budgets: đặt cost budget **$15/tháng**, email ở 50%, 80%, 100% và
  forecast vượt ngân sách. Loại credits khỏi phép tính để thấy chi phí tài nguyên
  trước khi credit bù trừ. Budget cảnh báo có độ trễ, **không phải công tắc ngắt**.
- Bật MFA; không tạo access key của root để deploy.
- Chỉ tạo một instance. Không cần RDS, ElastiCache, NAT Gateway hay load balancer.
- Xem đúng giá, IPv4 và transfer allowance ở màn hình xác nhận. 1,5 TB là hạn mức
  theo gói/region, không phải băng thông vô hạn. Worker tải và upload media cũng
  tiêu lưu lượng. Không tự động mua thêm tài nguyên bằng script.
- Lightsail vẫn tính tiền instance khi **stopped**. Muốn bỏ tài nguyên phải xóa
  instance sau khi đã sao lưu; kiểm tra cả snapshot, disk và IP còn lại.

Nguồn AWS: [Free plan](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html),
[Budgets](https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html),
[Lightsail billing](https://aws.amazon.com/lightsail/faq/),
[giá](https://aws.amazon.com/lightsail/pricing/).
AWS credit không trả phí Vercel, Supabase, R2 hoặc GitHub Actions/Packages.

## 2. Tạo máy và DNS

1. Lightsail → Create instance → Linux → **OS Only, Ubuntu 24.04 LTS**.
2. Chọn gói **2 GB RAM / 2 vCPU / 60 GB SSD**, xác nhận giá $12 và transfer trong
   console của bạn. Workflow build `linux/amd64`; chọn máy x86_64, không ARM.
3. Chọn region gần API/database. Nếu database/API hiện ở Frankfurt thì không tự ý
   chuyển riêng worker sang Singapore mà chưa đo độ trễ.
4. Gắn Static IP vào instance; tạo DNS A `queue.YOUR_DOMAIN` tới IP đó. Nếu dùng
   Cloudflare, chọn **DNS only**, không bật proxy HTTP cho Redis.
5. Firewall Lightsail: TCP 22 cho SSH, TCP 80 cho Certbot HTTP challenge, TCP 6380
   cho Redis TLS. Không mở 6379, 4000, 3000 hoặc giao diện quản trị Redis.
6. Ban đầu giới hạn SSH theo IP của bạn. Nếu dùng workflow với GitHub-hosted runner,
   runner cần truy cập được SSH; IP runner không cố định. Cần firewall cho phép
   nguồn runner hoặc dùng runner có IP cố định. Không giả định rule “My IP” cho phép
   Actions kết nối. Nếu mở SSH rộng, chỉ dùng key, tắt password/root login và cân
   nhắc fail2ban. Redis public bắt buộc TLS + mật khẩu đã sinh.

Các ví dụ hostname dưới dùng `queue.example.com`: thay bằng hostname thật của bạn.
Không bắt buộc có domain: có thể dùng chứng chỉ IP cho Static IPv4, xem mục 4.
Không tạo AAAA nếu chưa cấu hình IPv6 và firewall tương ứng.

## 3. Cài Docker và đưa cấu hình lên

SSH bằng user `ubuntu`. Với Ubuntu 24.04:

```bash
sudo apt update
sudo apt install -y docker.io docker-compose-v2 git certbot openssl
sudo systemctl enable --now docker
sudo docker compose version
```

Cần Compose hỗ trợ `up --wait`. Nếu package hệ điều hành không có hoặc quá cũ,
cài Engine và Compose plugin theo [Docker Ubuntu](https://docs.docker.com/engine/install/ubuntu/).
Không cần cài Node.js/FFmpeg trên host; image đã có.

Sau khi thay đổi này đã được merge theo `feat/chore → staging → production`, lấy
code production bằng deploy key chỉ đọc hoặc copy riêng `compose.workers.yml`
và thư mục `deploy/workers` lên máy. Ví dụ clone một lần:

```bash
git clone --branch production YOUR_REPOSITORY_URL ~/Dwell
cd ~/Dwell
sudo bash deploy/workers/prepare-host.sh queue.example.com
sudo nano /opt/dwell/workers.env
```

Script chuẩn bị `/opt/dwell`, sinh mật khẩu Redis 64 ký tự hex, ACL, URL Redis và
mẫu env; chạy lại không xoay mật khẩu hoặc ghi đè env. Không log secrets. Dữ liệu
thật ở ngoài Git checkout. Không chạy hai instance worker production với env này.

Điền các giá trị còn thiếu trong `/opt/dwell/workers.env`:

- `DATABASE_URL`: database production, có TLS. Dùng pooler phù hợp Prisma nếu
  database hạn chế connection. Nếu cần CA riêng, cung cấp `DATABASE_CA_CERT` đúng
  cách; không tắt kiểm tra TLS.
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`: **giống API Vercel**. Worker email
  giải mã job bằng khóa suy ra từ refresh secret; khác khóa sẽ không gửi được mail.
- SMTP: host/port/TLS/user/password, địa chỉ gửi đã xác minh.
- R2: account, access key, secret, bucket và public origin giống API production.
- `PASSWORD_RESET_WEB_ORIGIN`: URL Web thực tế, không có dấu `/` cuối.
- `MEDIA_STORAGE_BUDGET_BYTES`: hạn mức ứng dụng cho media, không phải giới hạn chi
  phí AWS/R2, và không thay thế quota trong dashboard nhà cung cấp.

`REDIS_URL` đã được script điền; giữ nguyên. Không gửi env vào chat hoặc commit.
Nếu mẫu vẫn có `REPLACE_` hoặc database placeholder, script deploy sẽ từ chối chạy.

## 4. TLS Redis và tự gia hạn

### Dùng Static IPv4, không mua domain

Ví dụ IP `13.239.150.193`: thay bằng Static IPv4 thực tế nếu khác. Bỏ qua bước DNS.
Chạy prepare với IP thay cho hostname:

```bash
sudo bash deploy/workers/prepare-host.sh 13.239.150.193
```

Certbot apt 2.9 trên Ubuntu 24.04 chưa hỗ trợ chứng chỉ IP. Dùng Snap mới (5.4 trở
lên); không cài chồng rồi vô tình gọi bản apt:

```bash
sudo apt remove -y certbot
sudo apt install -y snapd
sudo snap install --classic certbot
sudo /snap/bin/certbot --version
sudo /snap/bin/certbot certonly --standalone --preferred-profile shortlived --ip-address 13.239.150.193
sudo bash deploy/workers/renew-tls.sh
sudo install -m 0755 deploy/workers/renew-tls.sh /etc/letsencrypt/renewal-hooks/deploy/dwell-redis
sudo /snap/bin/certbot renew --dry-run
sudo systemctl status snap.certbot.renew.timer --no-pager
```

Nếu đã cấp chứng chỉ và dry-run thành công, chỉ cần chạy prepare, copy chứng chỉ
và cài hook; không yêu cầu cấp lại. Snap tự có renewal timer, không bật thêm apt
`certbot.timer`. Chứng chỉ IP hết hạn sau khoảng sáu ngày, cần giữ cổng 80 và timer
hoạt động. Script dùng tên certificate trùng IP trong `/etc/letsencrypt/live/IP`.
Nguồn: [Let's Encrypt IP certificates](https://letsencrypt.org/2026/03/11/shorter-certs-certbot/).

### Dùng hostname có DNS riêng

Sau khi DNS đúng và cổng 80 mở:

```bash
sudo certbot certonly --standalone -d queue.example.com
sudo bash deploy/workers/renew-tls.sh
sudo install -m 0755 deploy/workers/renew-tls.sh /etc/letsencrypt/renewal-hooks/deploy/dwell-redis
sudo systemctl enable --now certbot.timer
sudo certbot renew --dry-run
```

Hook copy full chain/private key với quyền cho UID Redis, rồi restart Redis nếu đã
deploy. Worker kết nối lại; API có thể gặp lỗi enqueue ngắn trong lúc restart.
Giữ cổng 80 cho HTTP challenge, hoặc chuyển Certbot sang DNS challenge nếu muốn
đóng cổng đó. Hook thật cần được kiểm tra riêng khi gia hạn; dry-run thường không
chạy deploy hook. Không dùng self-signed cert hoặc tắt kiểm tra TLS ở Vercel.

Redis chỉ công khai **TLS 6380**. Worker dùng `redis:6379` có password trong mạng
Docker riêng, không công khai 6379 và không vòng qua IP public/NAT để kết nối.
Healthcheck Redis kiểm tra kết nối nội bộ; cần kiểm tra TLS public riêng. ACL/password
nằm ngoài repo; AOF và database Redis nằm trong volume `dwell-workers_redis-data`.

## 5. Giới hạn máy 2 GB

| Container | RAM tối đa | CPU tối đa |
| --------- | ---------- | ---------- |
| Redis     | 256 MiB    | 0,20       |
| Email     | 256 MiB    | 0,20       |
| Media     | 1 GiB      | 1,50       |

Tổng cap 1,5 GiB, để khoảng 0,5 GiB cho OS/Docker. Redis `maxmemory=96mb`,
`noeviction`, AOF mỗi giây; phần RAM còn lại dành cho overhead và persistence.
Khi đầy Redis từ chối ghi thay vì đẩy job ra ngoài. Theo dõi queue và lỗi enqueue;
không tự tăng cap khi chưa đo RAM.

Media đặt `MEDIA_WORKER_CONCURRENCY=1`: một slot **chung cho cả hàng đợi ảnh và
media**, không chỉ một slot mỗi queue. Job khác chờ, BullMQ vẫn giữ lock. Mặc định
khi không cấu hình biến này vẫn giữ hành vi hai ảnh + một media của môi trường cũ.
Đây là giới hạn mỗi tiến trình: không scale thêm replica media trên máy 2 GB.

Giới hạn heap Node không bao gồm toàn bộ bộ nhớ FFmpeg/Sharp; container vẫn có thể
OOM với file nặng. CPU Lightsail có baseline/burst, nên phải theo dõi burst capacity
khi xử lý nhiều video. Swap không thay thế RAM; Compose không cho container dùng
thêm swap. File tạm media ghi ra disk, không mount tmpfs ăn RAM.

Mỗi container tự xoay stdout/stderr ở 10 MiB × 3 file. Không có cron prune toàn máy.
Script deploy chỉ dọn image của repository worker, giữ bản hiện tại và bản trước.
Volume Redis không bị xóa. Docker build chạy trên GitHub Actions, không trên máy.

## 6. Thiết lập CI/CD và registry

Workflow `.github/workflows/workers.yml` build image có tag full commit SHA vào
GHCR. Workflow Web gọi nó trên `production` sau khi Web/API checks và API release
thành công. Các thay đổi API/worker phải tương thích job đang nằm trong queue:
API có thể được promote trước worker. Không dùng quy trình này cho thay đổi job
không tương thích nếu chưa có kế hoạch chuyển đổi.

### Registry

Tên image được chuyển sang chữ thường:

```text
ghcr.io/OWNER/REPOSITORY-workers:FULL_COMMIT_SHA
```

Với package private, tạo GitHub token quyền tối thiểu `read:packages`, authorize
SSO nếu tổ chức yêu cầu, rồi đăng nhập Docker **bằng sudo** trên AWS:

```bash
read -r -p 'GitHub username: ' DWELL_GH_USER
read -r -s -p 'GitHub read:packages token: ' DWELL_GH_TOKEN
printf '\n'
printf '%s' "$DWELL_GH_TOKEN" | sudo docker login ghcr.io -u "$DWELL_GH_USER" --password-stdin
unset DWELL_GH_TOKEN
```

Token không được đưa vào shell command dạng literal hay commit. Quyền publish
trong workflow dùng `GITHUB_TOKEN`, không cần AWS access key. Package public không
cần login để pull, nhưng chỉ chọn public nếu chấp nhận công khai image/code bên trong.
Kiểm tra GitHub Actions/Packages quota và billing; AWS credit không bao gồm chúng.

### SSH và GitHub secrets

Tạo key deploy riêng **trên máy cá nhân**, không dùng root AWS key:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/dwell_workers_ci -C dwell-workers-ci
```

Đưa public key vào `~ubuntu/.ssh/authorized_keys` trên server. User cần `sudo -n`
cho script Docker (Ubuntu Lightsail thường đã có); key này có quyền triển khai
và do đó quyền cao trên máy. Giới hạn người có quyền sửa workflow/environment.
Private key giữ trong GitHub Actions secrets, không copy vào source.

Thêm secrets trong GitHub environment `production` hoặc repository:

| Secret                    | Nội dung                                 |
| ------------------------- | ---------------------------------------- |
| `WORKERS_SSH_HOST`        | Static IP hoặc hostname SSH              |
| `WORKERS_SSH_USER`        | `ubuntu`                                 |
| `WORKERS_SSH_KEY`         | Private deploy key, đầy đủ nhiều dòng    |
| `WORKERS_SSH_KNOWN_HOSTS` | Dòng known_hosts đã kiểm tra fingerprint |

Để lấy known_hosts, chạy `ssh-keyscan -t ed25519 -H YOUR_STATIC_IP` trên máy cá nhân, rồi
đối chiếu fingerprint với `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub` trong
Lightsail browser SSH. Không dùng kết quả scan chưa kiểm tra, không tắt host checking.

Chỉ sau khi env, TLS, registry login và SSH đã sẵn sàng, đặt repository variable:

```text
WORKERS_DEPLOY_ENABLED=true
```

Lần đầu chạy Actions → **AWS workers** → Run workflow → `production`, trên commit
đã qua CI. Không tạo instance AWS tự động. Những lần sau merge `production` sẽ
build/publish, upload Compose/scripts, pull image và thay worker. Source không
cần `git pull` trên AWS. Workflow upload vào `~/dwell-release`; cấu hình runtime
nằm ở `/opt/dwell/app`, credentials ở `/opt/dwell`.

Healthcheck worker kiểm tra **startup đã hoàn tất**, không chứng minh SMTP/R2/DB
luôn hoạt động sau đó. Deploy chờ healthy; nếu fail và đã có bản cũ, script cố
khôi phục image cũ. Rollback image không rollback schema, env hay Compose; các
thay đổi hạ tầng cần kiểm tra riêng. Không chạy migration từ máy worker.

## 7. Kiểm tra, cập nhật env và rollback

Chạy trong thư mục runtime:

```bash
cd /opt/dwell/app
sudo docker compose --env-file /opt/dwell/compose.env --env-file /opt/dwell/image.env -f compose.workers.yml ps
sudo docker compose --env-file /opt/dwell/compose.env --env-file /opt/dwell/image.env -f compose.workers.yml logs --tail=100 worker-mail worker-media
sudo docker stats --no-stream
df -h
```

Thử quên mật khẩu, một ảnh, một video và upload đồng thời ảnh/video. Theo dõi log,
OOM/restart count, thời gian xử lý, queue backlog và CPU burst trong Lightsail.
Không dùng `docker compose config` không có `-q` ở log công khai vì có thể in env.

Sau khi sửa `/opt/dwell/workers.env`, cần **recreate**, không chỉ restart:

```bash
cd /opt/dwell/app
sudo docker compose --env-file /opt/dwell/compose.env --env-file /opt/dwell/image.env -f compose.workers.yml up -d --no-deps --force-recreate --wait worker-mail worker-media
```

Rollback worker về image đã giữ:

```bash
DWELL_PREVIOUS_IMAGE=$(sudo sed -n 's/^WORKERS_IMAGE=//p' /opt/dwell/previous-image.env)
sudo bash ~/dwell-release/deploy/workers/deploy.sh "$DWELL_PREVIOUS_IMAGE"
```

Nếu chưa có release trước thì file chưa tồn tại. Khi rollback vẫn giữ cấu hình
runtime mới; schema/job phải tương thích bản cũ. Không tự quay lại API Vercel.

Không chạy `docker compose down -v`, `docker volume prune` hay `docker system
prune --volumes`: chúng có thể xóa queue. AOF/volume không thay thế backup ngoài
máy. Snapshot có phí; chọn lịch/retention trong ngân sách, và kiểm thử khôi phục
trên Redis tách biệt trước khi phụ thuộc vào queue cho dữ liệu quan trọng.

## 8. Kết nối Vercel

Trong project **API** trên Vercel đặt `REDIS_URL` dùng **cùng mật khẩu** từ
`/opt/dwell/redis-password`, nhưng đổi địa chỉ nội bộ thành IP/hostname public, TLS
và port 6380. Ví dụ `rediss://default:PASSWORD@13.239.150.193:6380/0`.
Không copy URL `redis:6379` của worker sang Vercel: hostname này chỉ có trong Docker.
API bỏ DNS SNI khi dùng IP, vẫn giữ xác minh CA và IP trong certificate. Đặt `MAIL_ENABLED=true`
nếu dùng email, giữ JWT/R2/database nhất quán rồi redeploy API. Workflow Vercel
hiện ưu tiên GitHub secret `API_REDIS_URL`, nên cũng cập nhật secret này nếu đang
sử dụng; tránh lần deploy sau ghi đè URL mới bằng URL cũ.

Chưa đổi Redis production trước khi worker mới healthy và có kế hoạch chuyển
queue cũ: đổi `REDIS_URL` không di chuyển job pending. Khi đổi từ Redis cũ, dừng
producer hoặc chặn thao tác liên quan trong thời gian ngắn, drain queue cũ rồi
chuyển producer/worker cùng đích. Không dùng chung staging và production Redis
database/bucket/DB/credentials.
