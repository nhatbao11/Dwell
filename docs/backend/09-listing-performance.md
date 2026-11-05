# Hiệu năng truy vấn tin đăng

Các số đo sau ghi nhận trước khi chuyển media sang một bucket public; chưa phải benchmark lại của toàn bộ flow R2 mới. Đây là số liệu lịch sử; bản tối ưu UX phía dưới đã thay đổi truy vấn owner để hỗ trợ bộ lọc và counts đầy đủ. Đo ngày 05/11/2026 trên PostgreSQL 16/PostGIS local trong Docker, Node 22.23.4. Fixture riêng có 3.000 tin, 36.000 revision (12 revision/tin), 3.000 publication còn hạn, mô tả 6.000 ký tự, 10 media dùng lại; mọi tin thuộc cùng một owner để gây tải danh sách chủ nhà. Mỗi phép đo làm nóng một lần rồi lấy median 7 lần. Đây là thời gian gọi service gồm SQL/driver/chuyển đổi dữ liệu, không gồm HTTP/JWT, Internet hoặc R2 thật. Không phải SLA production.

## Kết quả trước/sau

| Đọc dữ liệu                                  | Trước (ms) | Sau (ms) |
| -------------------------------------------- | ---------: | -------: |
| Hàng đợi admin, trang 20 tin                 |      65,59 |    15,91 |
| Admin tìm không dấu + lọc pending            |     175,08 |    59,85 |
| Tin công khai mới nhất, trang 12 tin         |      28,52 |    12,29 |
| Công khai lọc giá từ 3,8 triệu, giá tăng dần |     105,67 |     6,04 |
| Công khai trong bán kính 1 km                |     112,81 |    63,58 |
| Chủ nhà, trang 20 tin                        |       8,64 |    11,06 |

Danh sách chủ nhà có thêm chi phí dựng JSON ở DB nên chưa nhanh hơn khi DB ở ngay local. Đổi lại, truy vấn trang/count/revision/publication được gộp thành một statement, sau đó đọc media một batch. Kiểm tra riêng bằng TCP proxy local trì hoãn mỗi phản hồi server 40 ms, làm nóng rồi lấy median 5 lần, cho kết quả chủ nhà **382,41 → 97,11 ms**. Đây là độ trễ mô phỏng để kiểm tra tác động của giảm round trip, không phải số đo Supabase thực tế. Benchmark thường không bật proxy này.

`EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)` xác nhận:

- Admin dùng `listing_revision_latest_cover_idx`, `Index Only Scan` đọc lịch sử nhẹ thay vì kéo toàn bộ JSON draft qua bước tìm revision mới nhất. Shared buffer hits của query trang/count giảm khoảng 7.801 cho mỗi query cũ xuống 1.062 cho statement mới.
- Lọc giá dùng `listing_revision_rent_idx` sau `ANALYZE`; execution time của statement mới khoảng 3,4 ms ở lần lấy plan. Các sample service bên trên bao gồm thêm driver/chuyển đổi dữ liệu.
- Công khai mới nhất hydrate JSON/media sau LIMIT; shared hits của statement mới khoảng 879, thay cho hai query cũ khoảng 7.569 và 7.874.
- Giữ nguyên kết quả phân trang, tổng số và thứ tự. Trang nằm ngoài phạm vi trả mảng rỗng nhưng vẫn giữ total đúng.

## Thay đổi

- Admin lấy page và counts trong cùng một snapshot SQL; chỉ đọc đầy đủ draft/owner của trang được chọn. Không đọc latest revisions hai lần rồi hydrate lại qua ORM.
- Bản đo lịch sử: chủ nhà lấy page/count/latest revision/publication trong một statement. Bản mới đọc metadata trạng thái cho toàn bộ tin thuộc owner để lọc/count chính xác trước LIMIT; chỉ hydrate draft/media cho trang được chọn. Lookup media bằng Map theo ID, không quét cả batch cho từng tin.
- Công khai dùng CTE nhẹ chứa ID/sort key, chia sẻ kết quả lọc cho count và page. Chỉ lấy các trường summary và ảnh bìa từ DB sau LIMIT; không dựng gallery/video/mô tả rồi bỏ đi. Detail vẫn đầy đủ như trước.
- Bộ lọc JSON dùng tên trường cố định để expression index khớp; giá trị người dùng vẫn được bind. Tìm tiếng Việt không dấu dùng chuẩn hóa NFD và bỏ dấu, giữ tìm chuỗi literal kể cả `%`/`_`.
- Mô tả media được tái sử dụng một lần cho mỗi asset trong mỗi request chủ nhà/admin. Sau thay đổi một bucket public, GET media dùng URL ổn định, không còn ký URL đọc; chỉ PUT upload được ký. Map trong request không cache quyền/trạng thái hiển thị giữa các request.
- Quota upload ngày gộp count và sum trong một aggregate. File trùng được tái sử dụng dưới khóa owner trước khi vào khóa ngân sách toàn cục. Với grant mới, SUM ngân sách và INSERT vẫn ở trong khóa/transaction, không bỏ cơ chế chống vượt trần.

Migration `202611050001_listing_read_indexes` bổ sung hai index và chạy ANALYZE để thu thập thống kê expression cho dữ liệu đã có. Index làm tăng chi phí lưu trữ/ghi; chỉ thêm cho hai đường truy vấn đã đo. Migration chưa tự áp dụng lên Supabase.

Không giữ cache TTL cho danh sách hoặc quyết định visibility. Chi tiết mới cache payload revision bất biến sau kiểm tra visibility trực tiếp; cache không thay việc kiểm tra ẩn tin, khóa tài khoản và hết hạn. Cache CDN media vẫn dùng URL bất biến theo bài 08. Offset sâu và tìm chuỗi không dấu trên hàng triệu tin chưa được đo; budget SUM toàn bảng cho grant mới vẫn là điểm cần theo dõi khi tăng quy mô.

## Đo lại

Tạo **database local dùng riêng**, chạy migration bằng DATABASE_URL/DIRECT_URL của DB đó rồi:

```bash
# --seed chỉ chạy một lần trên DB benchmark mới, tạo dữ liệu giả.
TEST_DATABASE_URL='postgresql://postgres:<local-password>@127.0.0.1:<port>/dwell_benchmark?schema=dwell' npm run perf:listings --workspace=@dwell/api -- --seed

# Các lần sau chỉ đọc fixture hiện có và EXPLAIN ANALYZE.
TEST_DATABASE_URL='postgresql://postgres:<local-password>@127.0.0.1:<port>/dwell_benchmark?schema=dwell' npm run perf:listings --workspace=@dwell/api
```

Tool yêu cầu TEST_DATABASE_URL trỏ vào loopback, bỏ qua DATABASE_URL của ứng dụng; không nhận URL cloud. Output chỉ gồm số đo, số lượng và tên index, không in records/credentials/SQL parameters. Không seed vào DB chạy integration tests vì sẽ làm thay đổi các phép đếm. Số liệu chuẩn trước/sau ở trên được lấy từ code trước tối ưu và code mới trên cùng fixture; tool trong repo đo phiên bản hiện tại.

Test regression dùng HTTP/PostGIS kiểm tra summary khớp detail, lọc tiện nghi, trang rỗng giữ total, tìm không dấu, nhiều trang admin, hạn hiển thị, publish đồng thời và upload grant trùng đồng thời. Unit test kiểm tra mỗi media chỉ dựng mô tả một lần trong request và file tái sử dụng không vào khóa ngân sách.

## Đợt tối ưu trải nghiệm và kiểm thử tải HTTP

Số đo lịch sử được lấy trước thay đổi lưu nháp local. Bản hiện tại chỉ upload khi xác nhận gửi ở bước cuối, tách upload khỏi thời gian chờ READY, theo dõi media theo lô, tách queue ảnh/video, tạo thumbnail 640 px, phân trang/lọc/count owner trên server. Chi tiết cache payload revision tối đa 60 giây sau kiểm tra visibility live; danh sách/facets chỉ single-flight. Areas cache 15 giây. Không thêm Redis round trip cho mỗi lượt đọc công khai.

Chạy lại trên fixture 3.000 tin/36.000 revision, một API instance local, pool DB tối đa **3 kết nối** (VERCEL=1). Mỗi mức chạy 500 request HTTP vào năm URL lặp lại: danh sách mới nhất, danh sách theo giá, một chi tiết, areas và facets. Đây là burst ngắn thuận lợi cho cache/gộp request, không mô phỏng truy vấn độc nhất, cold start Vercel, mạng Internet, xác thực/rate limit toàn ứng dụng, R2 thật hoặc upload/video đồng thời.

| Kết nối đồng thời | Request | Lỗi HTTP/JSON | p50 (ms) | p95 (ms) | Request/giây |
| ----------------- | ------: | ------------: | -------: | -------: | -----------: |
| 20                |     500 |             0 |    36,06 |    70,27 |          495 |
| 50                |     500 |             0 |    55,00 |   158,79 |          728 |
| 100               |     500 |             0 |    76,18 |   548,31 |          777 |

p95 ở mức 100 vẫn vượt mục tiêu ban đầu 500 ms. Chưa đo LCP trên trình duyệt/4G, chưa chứng minh năng lực production hoặc tải kéo dài. Không dùng số người đồng thời này để suy ra số người online thực tế. Cần staging cùng region/API/Supabase và cấu hình CDN thật để đo tiếp. Xem kết quả máy đọc được tại [listing-load-results.json](listing-load-results.json).

Đếm trạng thái toàn bộ owner trước LIMIT có chi phí: fixture cực đoan một owner sở hữu 3.000 tin, median khoảng 30 ms; đổi lại total/counts/filter đúng. Không đánh đổi tính đúng để chỉ đếm trang đầu. Index geography `listing_revision_location_idx` đã có sẵn và được planner dùng cho truy vấn chọn lọc bán kính 0,1 km; không thêm index geography trùng. Với bán kính phủ nhiều dữ liệu, planner có thể chọn đường join khác; không ép index.

Chạy lại với DB local riêng đã migrate và seed một lần:

```bash
VERCEL=1 TEST_DATABASE_URL='postgresql://postgres:<local-password>@127.0.0.1:<port>/dwell_benchmark' npm run perf:listings --workspace=@dwell/api -- --load
```

API regression: 42 pass, 2 optional skip trong bộ mặc định; test FFmpeg thật và Redis worker thật đã chạy riêng và đều pass. Test Redis dùng instance local tạm, giữ một video đang chạy và xác nhận hai ảnh vẫn được xử lý, ảnh thứ ba chờ đúng slot; cleanup chạy ngay lúc khởi động. Web có 34 test pass, build production và lint pass. Các test dùng storage mock để kiểm tra logic và ảnh decode thật; không thay kiểm thử CORS/CDN/credentials trên Cloudflare.
