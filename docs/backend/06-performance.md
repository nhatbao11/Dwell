# Hiệu năng đọc dữ liệu tài khoản

## Nguyên nhân đo được

Đo ngày 04/11/2026 từ môi trường phát triển tới Supabase đang đặt tại EU Central, ba mẫu mỗi phép đo, dữ liệu rất nhỏ. Đây là phép đo thời gian gọi Prisma đầu-cuối, không phải benchmark tải lớn hoặc p95.

| Phép đo | Trước | Sau |
| --- | --- | --- |
| SELECT 1 (kết nối đã mở) | 205–263 ms | Độ trễ đường truyền vẫn còn |
| Kết nối đầu tiên + SELECT 1 | Khoảng 1.65 giây | Pool giữ lại một kết nối sau khi đã mở |
| Thống kê tài khoản | 7 lượt SQL, 1.69–2.46 giây | 1 lượt SQL, 204–327 ms |
| Danh sách đầu tiên | 5 lượt SQL, 1.34–1.46 giây | 1 lượt SQL, 202–207 ms |
| Kiểm tra phiên qua quan hệ Prisma cũ | 3 lượt SQL, 613–822 ms | Đổi sang 1 câu JOIN + mảng role, vẫn đọc quyền/thu hồi thật |
| Transport Web mỗi request quản trị | `/auth/me` rồi API dữ liệu | Chỉ API dữ liệu; khi 401 mới refresh và thử lại một lần |

Độ trễ mạng vài trăm ms nhân với nhiều lượt DB tuần tự là vấn đề lớn ở đây. Thêm index đơn thuần hoặc Redis không loại được các lượt gọi thừa. Thời gian toàn trang còn gồm kiểm tra phiên ban đầu, HTTP và render; không được dùng số 202 ms của truy vấn danh sách để tuyên bố toàn trang tải trong 202 ms.

## Thay đổi

- Truy vấn danh sách dùng một statement: lọc tài khoản, đếm, lấy trang, role và đăng nhập gần nhất; count/trang cùng snapshot. Lookup quan hệ chỉ cho các dòng của trang, không lấy toàn bộ phiên. Chỉ chọn trường được phép hiển thị.
- SQL động qua `Prisma.sql` và bind parameters; từ khóa ASC/DESC chỉ chọn từ hai SQL literal cố định. Tìm kiếm escape `%`, `_`, `\`; không dùng `$queryRawUnsafe`.
- Hồ sơ và lịch sử quản trị cũng dùng một statement mỗi endpoint; lịch sử có LEFT JOIN lấy tác giả, count và trang cùng snapshot.
- Thống kê dùng conditional aggregates và EXISTS, không đếm trùng khách hàng có hai vai trò.
- Auth giữ kiểm tra DB trực tiếp mỗi request API; không cache quyền hoặc phiên đã thu hồi. Thu hồi/khóa vẫn có hiệu lực ở request kế tiếp.
- Index `auth_sessions(user_id, created_at DESC)` phục vụ đăng nhập gần nhất; index `users(created_at DESC, id DESC)` phục vụ thứ tự tài khoản. Index role/user và session PK đã có. Không thêm index B-tree cho `%keyword%` vì không giải quyết được contains search; cân nhắc pg_trgm khi có dữ liệu và EXPLAIN thực tế.
- Pool tối đa 10 kết nối mỗi instance, giữ tối thiểu 1 kết nối đã mở, idle timeout 30 giây cho phần dư, connection timeout 10 giây và TCP keepalive. Pool min không tự mở kết nối khi startup; request đầu tiên vẫn có chi phí kết nối. Nhiều instance cần tính lại ngân sách tổng kết nối.
- Cache đọc phía trình duyệt: bộ nhớ riêng theo account + query, TTL 15 giây, tối đa 50 mục, gộp request trùng đang chạy. Không lưu localStorage, không cache token/mật khẩu. Response HTTP vẫn no-store.
- Xóa cache trước/sau mutation, khi đăng xuất/đăng nhập/refresh phiên, 401/403; phát tín hiệu qua các tab khi mutation. Đọc đang chạy trước lúc xóa không được ghi trả dữ liệu cũ vào cache.
- Nút Làm mới bỏ qua cache. Thay đổi từ một thiết bị khác có thể hiển thị cũ trong cửa sổ TTL khi đọc lại; đây là cache hiển thị, không phải nguồn phân quyền. F5 làm mất cache và gọi API/DB lại.
- Khóa điều phối cookie refresh giữa các tab vẫn được giữ: chưa chạy song song mọi request để tránh hai request cùng rotate một refresh token. Lượt `/auth/me` bị bỏ, không bỏ kiểm tra Guard tại Nest.

## Đo lại

Từ thư mục gốc:

```bash
npm run perf:reads --workspace=@dwell/api
```

Lệnh build rồi đọc DB được cấu hình trong `apps/api/.env`. Chỉ in thời gian, không in tài khoản, token hay URL. Phép đo `EXPLAIN ANALYZE SELECT 1` tách thời gian thực thi server khỏi thời gian đầu-cuối. Không migrate hoặc ghi dữ liệu. Lần đo gần nhất: SELECT 1 server planning 0.021 ms, execution 0.020 ms, trong khi thời gian đầu-cuối 279–309 ms khi kết nối ấm. Phần chênh này gồm đường truyền, pooler, adapter và serialization; không phải toàn bộ là thời gian chạy SQL.

Kiểm thử gồm SQL injection/literal wildcard, trang rỗng nhưng total đúng, bộ lọc, phiên/role thật, transport refresh, TTL/single-flight/cache invalidation, và thao tác qua trình duyệt.

Kiểm tra trình duyệt production local sau thay đổi: quay hồ sơ → danh sách trong cửa sổ TTL mất 62 ms, không có GET quản trị; nút Làm mới phát sinh request lấy danh sách và thống kê. Đây là một mẫu kiểm tra UI local, không đại diện latency production.

## Redis và vùng triển khai

Chưa thêm Redis trong đợt này. Sau khi giảm số lượt truy vấn, có thể cache thống kê chung phía API bằng Redis khi có nhiều instance và tải đọc thực tế; cần xóa cache sau commit của đăng ký, đổi role, khóa và xác minh. Cache dữ liệu và kiểm tra quyền là hai việc riêng. Không gắn CacheInterceptor toàn bộ controller quản trị mà bỏ qua phạm vi tài khoản và invalidation.

API nên đặt gần DB; Web server chuyển tiếp nên gần API. Người dùng ở Việt Nam nhưng DB ở EU Central sẽ có độ trễ đường truyền thấy rõ khi chạy API local. Chuyển vùng DB là thao tác hạ tầng riêng cần lập kế hoạch dữ liệu, không tự đổi connection string hoặc chuyển project. Khi dev dài hạn có thể dùng PostgreSQL local đã migrate để không phải đi đường truyền quốc tế mỗi lượt.

Nguồn chính thức: [Prisma raw SQL và parameter binding](https://www.prisma.io/docs/orm/v7/prisma-client/using-raw-sql/raw-queries), [PostgreSQL FILTER](https://www.postgresql.org/docs/current/sql-expressions.html), [node-postgres Pool](https://node-postgres.com/apis/pool), [NestJS caching](https://docs.nestjs.com/techniques/caching).
