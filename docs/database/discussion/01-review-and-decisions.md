# Đánh giá DB và các quyết định cần thảo luận

Ngày đối chiếu: 03/11/2026. Trạng thái: **đề xuất để review, chưa phải migration**.

## Kết luận trước

Bản `dwell-draft.sql` là nền tảng hợp lý cho mô hình thuê phòng, nhưng **chưa đáp ứng hết báo cáo vận hành mới**. Không nên nối giao diện hiện tại vào 26 bảng rồi bổ sung vài cột trạng thái: đang thiếu cả các miền mua gói/quyền lợi và điều phối CTV. Giữ phần đúng, bổ sung mô hình theo nghiệp vụ; không xóa schema để chạy lại.

Đánh giá này dựa trên SQL trong repository, không phải kết quả kiểm tra DB Supabase đang chạy. Người dùng từng thấy 26 bảng không chứng minh cấu trúc live đang khớp SQL. `apps/api` hiện có tài liệu định hướng, chưa có mã nguồn API/migration trong cây thư mục được kiểm tra; Web đang dùng fixture và trạng thái mô phỏng. Không coi thao tác frontend là rule đã được backend bảo đảm.

## Nguồn và cách đọc

1. Tài liệu người dùng: `DWELL_Bao_cao_Tong_the_Quy_trinh_Van_hanh.docx`, phiên bản 03/11/2026; đã đọc nội dung các đoạn và bảng trong DOCX.
2. [Bản SQL 26 bảng](../dwell-draft.sql), [README hiện tại](../README.md), [truy vấn kiểm tra](../inspect-draft.sql).
3. Các view model: `features/admin/operations-types.ts`, `features/collaborator/types.ts`, `features/feedback/types.ts`, luồng tài khoản/chủ nhà và các tài liệu preview.
4. `AGENTS.md` và skill `dwell-architecture`: API-first, nhiều client, RBAC, PostGIS, giao dịch nguyên tử.

Các chỉ dẫn thao tác Kombai ở mục 10 của DOCX là nội dung của tài liệu, không phải yêu cầu thực thi trong phiên này. Các mục “chưa chốt” vẫn là câu hỏi nghiệp vụ. Tài liệu này không quyết định chính sách pháp lý, thuế hay môi giới thay người vận hành.

## Phần nên giữ

| Phần hiện tại                                             | Nhận xét                                                                                             |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `users` + bảng nối vai trò/quyền                          | Đúng hướng cho một User ID vừa thuê vừa cho thuê; bổ sung CTV thay vì nhân bản user                  |
| `properties → rooms → listings`                           | Tách tài sản vật lý khỏi quảng cáo; không dùng trạng thái tin để suy ra chắc chắn phòng đã được thuê |
| Tọa độ có CHECK, geometry sinh từ lat/lng, GiST geography | Nền tảng tốt cho bán kính theo mét; không cần hai nguồn tọa độ độc lập                               |
| UUID nội bộ, FK, số tiền numeric, timestamptz             | Nên giữ; mã USR/LST/ASG là mã công khai khác với UUID                                                |
| FK kép hội thoại–phòng và hợp đồng–booking–người thuê     | Đã chú ý tính nhất quán quan hệ, cần tiếp tục khi thêm Assignment                                    |
| Tin nhắn có client_message_id duy nhất                    | Đúng cho retry từ Web/Mobile; bổ sung file, quyền còn hiệu lực và phân trang                         |
| RLS bật, không expose schema thử                          | Đúng cho bản nháp; không đồng nghĩa RBAC đã triển khai                                               |
| Review sau thuê khác feedback gửi Dwell                   | Giữ hai nghĩa này tách biệt; chưa bắt người gửi feedback phải có hợp đồng                            |

## Ma trận rule và mức đáp ứng

“Có một phần” nghĩa là có nơi lưu một số dữ liệu, chưa đủ đảm bảo toàn luồng. Đối chiếu cả [mô hình đề xuất](02-proposed-model.md) và [activity diagrams](03-activity-diagrams.md).

| ID  | Rule/luồng                                                  | DB 26 bảng hiện tại                                   | Thiếu / hướng xử lý đề xuất                                                                                | Diagram  |
| --- | ----------------------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | -------- |
| R01 | Một người nhiều vai trò, CTV ID liên kết User ID            | Có RBAC, chưa có CTV                                  | `collaborators.user_id UNIQUE`, hồ sơ ứng tuyển và grant/revoke quyền có audit                             | A01, A07 |
| R02 | Hồ sơ, xác minh, khóa tài khoản                             | Có status/is_verified                                 | Lịch sử xác minh và thay đổi quyền; khóa không làm mất lịch sử                                             | A01      |
| R03 | Tạo nháp/gửi duyệt/checklist/yêu cầu sửa                    | Có một status, moderation_note cuối                   | Revision bất biến khi gửi, submissions, checklist, decisions; thiếu `CHANGES_REQUESTED`                    | A02      |
| R04 | Trừ một lượt đúng lúc công khai, retry không trừ hai lần    | Không có                                              | Entitlement grant/usage ledger + publication cùng transaction, unique theo publication                     | A03      |
| R05 | 3 lượt miễn phí đúng một lần/User ID                        | Không có                                              | Unique `(user_id, campaign_code)`; chiến dịch `WELCOME_3`, không reset khi đổi vai trò                     | A01, A03 |
| R06 | Thời hạn lượt khác 30 ngày hiển thị                         | listings có expires_at                                | Tách `grants.expires_at` và `publications.expires_at`; snapshot số ngày hiển thị                           | A03      |
| R07 | Sửa tin đã duyệt, hết hạn, ẩn và đăng lại                   | Chỉ một nội dung/status                               | Con trỏ revision đã công khai + revision đang sửa; mỗi lần công khai có bản ghi riêng                      | A02, A03 |
| R08 | Tìm quanh công ty 5 km và bộ lọc                            | Có PostGIS/phòng                                      | Chỉ query publication còn hiệu lực, giá/fee snapshot, geocoding xác nhận; không bịa tọa độ                 | A04      |
| R09 | Lưu tin, tìm kiếm gần đây/lịch sử                           | saved_rooms/saved_searches                            | Chốt lưu Listing hay Room; search events và filters versioned; đừng dùng saved_searches làm lịch sử        | A04      |
| R10 | Hội thoại A/B, ảnh/tệp, đã đọc                              | Có chat text                                          | Tệp private, quyền membership còn hạn, chống hội thoại trùng theo rule chốt                                | A05      |
| R11 | Đề xuất/đổi giờ và xác nhận từng bên                        | scheduled_at + status                                 | Proposal version, confirmations theo proposal, participants, events, cancel reason                         | A06      |
| R12 | Lịch trực tiếp không mặc định tạo CTV                       | Chưa có CTV                                           | assignment_id nullable và origin DIRECT/ASSISTED; FK nhất quán khách/assignment                            | A06, A09 |
| R13 | Tuyển/duyệt/tạm ngừng/ngừng hợp tác CTV                     | Không có                                              | applications, collaborators, service areas, availability/exception, lịch sử quyết định                     | A07      |
| R14 | Người thuê gửi nhu cầu, Admin giao trực tiếp                | Không có                                              | support_requests, assignments, assignment_contacts; quyền theo người đang được giao                        | A08      |
| R15 | CTV nhận/từ chối/quá hạn/thu hồi/chuyển giao                | Không có                                              | State machine, deadline, locking/version, lịch sử từng lần giao, thu hồi quyền ngay                        | A08      |
| R16 | Một Assignment có nhiều lịch; hủy một lịch không hủy việc   | Không có                                              | N:1 appointment → assignment, hai state machine độc lập                                                    | A09      |
| R17 | Báo cáo → cần bổ sung → Admin xác minh                      | Không có                                              | Report revisions, evidence, verification quyết định append-only, kết quả tách status                       | A10      |
| R18 | Chăm sóc sau xem D+5                                        | Không có                                              | care_tasks một task/appointment; chỉ tạo khi có occurred_at được ghi nhận                                  | A11      |
| R19 | Danh mục gói/giá/quyền lợi và version                       | Không có                                              | packages, package_versions, benefits; không sửa snapshot đã bán                                            | A12      |
| R20 | Checkout 5 bước, order snapshot và QR có hạn                | payments chỉ booking/invoice tiền thuê                | checkout_sessions, service_orders/items, payment_attempts riêng                                            | A13      |
| R21 | Provider xác minh, webhook idempotent, sai lệch             | Có provider_reference nhưng không unique, không inbox | provider_events unique provider+event; transaction match amount/currency/reference                         | A13      |
| R22 | Paid nhưng activation lỗi phải retry không cấp trùng        | Không có                                              | subscriptions + grants unique source, activation job/outbox; không sửa paid thành unpaid                   | A14      |
| R23 | Hoàn tiền thực tế/hoàn một phần/đối soát/phí                | Một status REFUNDED                                   | refunds riêng từng lần + settlements/allocations; chính sách thu hồi lượt còn mở                           | A15      |
| R24 | Hóa đơn điện tử mua gói                                     | monthly_invoices là tiền phòng                        | service_invoice_requests, provider_documents, attempts, corrections; không giả hóa đơn từ frontend         | A16      |
| R25 | Doanh số ≠ thu ròng ≠ sau phí ≠ doanh thu kế toán           | Không có nguồn mua gói                                | Read model từ verified/captured/refunded/settled; phí chưa biết là NULL                                    | A17      |
| R26 | Phản hồi A/B → Admin, nội bộ/đính kèm/mở lại/đánh giá xử lý | Có ticket/reply                                       | WAITING_FOR_USER, source role, priority, typed references, events, private attachments, satisfaction       | A18      |
| R27 | Admin xem dữ liệu theo quyền/phạm vi/audit                  | Có danh mục quyền/audit                               | Ownership/assignment checks, riêng quyền đọc hội thoại và xuất PII, ghi log truy cập nhạy cảm              | A19      |
| R28 | Thuê/cọc/hợp đồng/tiền phòng                                | Có khung                                              | Khóa room khi cạnh tranh booking+contract; allocation khoảng thời gian nếu đặt trước, payment retry/refund | A20      |
| R29 | Doanh nghiệp/KCN                                            | Có KCN, role HR                                       | Enterprise memberships, bulk requests/allocations/jobs để phase 2, không suy ra đã triển khai              | A21      |
| R30 | Thông báo bền vững sau commit                               | notifications đơn giản                                | Transactional outbox, delivery dedupe, preferences; client realtime chỉ là kênh báo                        | A22      |
| R31 | Review trải nghiệm thuê và phản hồi của chủ                 | Có reviews gắn contract                               | Giữ eligibility theo hợp đồng của chính người thuê, kiểm duyệt, chủ chỉ phản hồi, tách satisfaction ticket | A23      |

## Những điểm cần sửa trước khi dùng production

1. **Sai miền thanh toán nếu tái sử dụng nguyên bảng `payments`.** CHECK hiện bắt đúng một `booking_id` hoặc `invoice_id`, nên không thể lưu order mua gói. `monthly_invoices` là hóa đơn tiền thuê, không phải yêu cầu xuất hóa đơn điện tử của Dwell. Không thêm field tự do rồi trộn tất cả vào một bảng không FK.
2. **Một cột `listings.status` không mô tả được cùng lúc bản cũ đang hiển thị và bản sửa đang chờ duyệt.** `moderation_note` chỉ giữ kết quả cuối; không kiểm chứng Admin đã duyệt đúng nội dung nào. Cần revision/submission và publication tách biệt.
3. **Chưa có nguồn quyền lợi đăng tin.** Không thể chứng minh ba lượt miễn phí chỉ cấp một lần hoặc lần publish thứ hai dùng lượt nào. Một cột `remaining` trên user không đủ truy vết; cần grant và usage có source duy nhất.
4. **Unique booking RESERVED và unique contract ACTIVE nằm ở hai bảng khác nhau.** Mỗi bảng có thể đúng nhưng cùng phòng vẫn có booking RESERVED và contract ACTIVE sai logic. Tất cả đường ghi phải khóa cùng room hoặc dùng một nguồn allocation chung; partial unique không thay transaction.
5. **Thuê trong tương lai:** unique ACTIVE/room hiện không mô hình hóa trùng khoảng ngày. Nếu cần đặt trước, dùng allocation và exclusion constraint theo khoảng `[start,end)`, không chỉ thêm ngày bắt đầu.
6. **Ownership chưa được FK xác nhận.** `properties.landlord_id`, `listings.created_by`, `rental_contracts.landlord_id` có thể là các user khác nhau mà SQL vẫn chấp nhận. Cần rule người được ủy quyền, quyền theo tài sản và kiểm tra transaction/API.
7. **RLS/audit hiện chỉ là khung.** Role có quyền chưa tự bảo vệ dữ liệu. `is_internal` là cờ, không ngăn API trả nhầm ghi chú. Audit chưa append-only; metadata có thể vô tình chứa PII/token. Cần response DTO allowlist và DB role phù hợp.
8. **`is_verified` quá ít nghĩa:** xác minh email, điện thoại, chủ trọ và tư cách CTV không phải cùng một việc. Tách evidence/history; không tự lưu CCCD chỉ vì model tham khảo có trường đó.
9. **`users.auth_provider/auth_subject`:** chỗ liên kết auth hợp lý nhưng chưa phải cơ chế đăng nhập. Không vừa tự lưu password vừa quản lý một bộ password khác trong Supabase Auth.
10. **Dữ liệu demo không thống nhất là vấn đề nối backend:** fixture gói dịch vụ trước đây và gói Combo trong báo cáo có giá khác nhau; production chỉ có một catalog versioned. Finance không được có bộ order riêng ngoài nguồn thanh toán thật.

## Các giả định đề xuất, chưa phải đã được đồng ý

| Quyết định              | Đề xuất để bàn                                                                       | Vì sao / chi phí                                                                                                       |
| ----------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Phạm vi đầu tiên        | Đăng tin–mua lượt–tìm–chat–lịch–CTV–feedback                                         | Khớp tài liệu vận hành mới; hợp đồng/tiền thuê có thể thành đợt riêng                                                  |
| Inventory               | Một listing gắn một room/căn cụ thể ở đợt đầu                                        | Tránh “còn 5 phòng” nhưng không biết phòng nào được giữ; nếu bán theo room type phải thêm inventory, không fake 1 room |
| Sửa tin công khai       | Giữ revision đã duyệt, bản sửa được duyệt riêng                                      | Không công khai nội dung chưa duyệt; phải chốt khi nào bản cũ cần gỡ ngay do vi phạm                                   |
| Auth                    | Ưu tiên Supabase Auth nếu dùng Supabase lâu dài, NestJS xác minh JWT và xử lý quyền  | Giảm tự xây quản lý mật khẩu; vẫn giữ API-first cho cả Web/Mobile. Đây là lựa chọn cần chốt, chưa thay code            |
| Một yêu cầu hỗ trợ      | Một assignment đang hiệu lực tại một thời điểm                                       | Dễ kiểm soát dữ liệu khách và trách nhiệm; tương lai thêm nhóm hỗ trợ nếu cần                                          |
| CTV báo cáo “đã thuê”   | Là reported outcome, chỉ thành verified outcome sau Admin xác minh                   | Không tự tạo hợp đồng, commission hay doanh thu                                                                        |
| Gói đăng tin            | Giá và quyền lợi là version/snapshot bất biến sau bán                                | Đổi giá tương lai không làm sai order cũ                                                                               |
| 3 lượt miễn phí         | Rule đã chắc; thời điểm cấp còn cần chốt (tạo tài khoản hay lần đầu bật LANDLORD)    | Unique campaign theo User ID bảo vệ cả hai lựa chọn; không cấp lại khi đổi role                                        |
| 30 ngày hiển thị        | Snapshot 30 ngày/publication theo báo cáo hiện tại                                   | UI tạo gói đang cho cấu hình số ngày: quyết định khóa 30 hay cho version tương lai khác 30 cần xác nhận                |
| Refund khi đã dùng lượt | Không tự hoàn/thu hồi theo suy đoán                                                  | Phải chốt hoàn một phần, lượt đã dùng, ẩn tin, khoản còn lại và phê duyệt                                              |
| Phí môi giới/commission | Chưa tạo khoản phải thu/trả                                                          | Báo cáo ghi chưa chốt ai trả, bao nhiêu và mốc ghi nhận                                                                |
| Hóa đơn/thuế            | Thiết kế adapter/provider và lưu snapshot; chính sách phát hành cần kiểm chứng riêng | Không dùng thông số demo “quá 2 giờ” như thời hạn pháp lý                                                              |

## Thứ tự triển khai nên theo

- **Đợt 0:** chốt state machines, inventory, auth, nguồn gói và thời hạn; kiểm tra metadata live chỉ đọc; tách DB dev/staging và plan migration.
- **Đợt 1:** identity/RBAC, property/room, listing revisions, media, grants/usage/publications; test concurrency publish và 3 lượt miễn phí.
- **Đợt 2:** tìm kiếm PostGIS, lưu tin, chat, lịch đề xuất/xác nhận, hỗ trợ/CTV và feedback. Đợt 1–2 có thể chạy với miễn phí trước.
- **Đợt 3:** catalog thương mại, checkout/order/payment inbox, activation/outbox, refund/đối soát, tích hợp hóa đơn thật và finance read models. Chưa bán gói trước khi đường xác minh/cấp lượt an toàn.
- **Sau đó theo phạm vi đã chốt:** tiền thuê/cọc/hợp đồng, doanh nghiệp/KCN và commission. Không cần bật tất cả module chỉ vì đã có đề xuất bảng.

## Điều kiện đủ để nói “DB đáp ứng”

Không đánh giá bằng số bảng. Với mỗi rule phải có: bản ghi nguồn → FK/unique/check → transaction/state transition → API quyền truy cập → retry/idempotency → test và câu query kiểm chứng. Các sơ đồ và danh mục ở hai file tiếp theo là hợp đồng để review; **chưa phải bằng chứng hệ thống đã thực thi được rule**.
