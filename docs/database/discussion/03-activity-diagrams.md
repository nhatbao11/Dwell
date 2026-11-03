# Activity diagrams và kiểm tra độ phủ DB

Các sơ đồ Mermaid flowchart dưới đây mô tả hoạt động, quyết định và ranh giới giao dịch. Chúng là sơ đồ hoạt động nghiệp vụ để review, không phải chứng nhận UML formal hay mã đang được triển khai. Mỗi Axx liên kết về bảng/rule ở [đánh giá](01-review-and-decisions.md) và [mô hình](02-proposed-model.md).

## A01. Tài khoản, nhiều vai trò, cấp lượt miễn phí

```mermaid
flowchart TD
  S([Bắt đầu]) --> U[Web hoặc Mobile đăng ký hoặc đăng nhập]
  U --> AUTH[Auth provider xác minh identity]
  AUTH --> OK{Hợp lệ và user không bị khóa?}
  OK -- Không --> DENY[Từ chối, không cấp quyền]
  OK -- Có --> MAP[Map subject tới users, không tạo user mới theo role]
  MAP --> ROLE{Thao tác chọn vai trò}
  ROLE -- TENANT hoặc LANDLORD --> GRANT[API kiểm policy, ghi user_roles và audit]
  ROLE -- ADMIN hoặc CTV --> REVIEW[Chỉ quy trình cấp quyền được phép, không tự gán]
  GRANT --> W{Đã đến mốc cấp WELCOME_3?}
  W -- Có --> TX[TX: INSERT grant 3 lượt, unique user và campaign]
  TX --> EXISTS{Đã có grant?}
  EXISTS -- Có --> KEEP[Giữ nguyên, không tái cấp]
  EXISTS -- Không --> NEW[Ghi grant và outbox]
  W -- Chưa --> HOME[Trả khu vực được phép]
  KEEP --> HOME
  NEW --> HOME
  REVIEW --> HOME
```

DB: users/auth identities, RBAC, grants, audit/outbox. Mốc cấp không làm thay invariant một lần/User ID. Khóa tài khoản phải chặn endpoint và job nhạy cảm, không chỉ nút đăng nhập.

## A02. Soạn tin, gửi kiểm duyệt, sửa và duyệt

```mermaid
flowchart TD
  S([Chủ trọ soạn tin]) --> P[Kiểm tra ownership hoặc ủy quyền tài sản]
  P --> D[Tạo listing và draft revision]
  D --> ACT{Lưu nháp hay gửi?}
  ACT -- Nháp --> SAVE[Lưu nội dung chưa công khai, không trừ lượt]
  SAVE --> D
  ACT -- Gửi --> V[Validate giá, phí, tọa độ, ảnh, video, điều kiện]
  V --> GOOD{Đủ điều kiện?}
  GOOD -- Không --> ERR[Trả lỗi cụ thể]
  ERR --> D
  GOOD -- Có --> SUB[Đóng băng revision, tạo submission]
  SUB --> ADM[Admin mở đúng revision, đánh giá 6 checklist]
  ADM --> DEC{Quyết định}
  DEC -- Cần sửa --> CH[Decision CHANGES_REQUESTED có lý do]
  CH --> REV[Tạo revision mới từ bản cũ]
  REV --> D
  DEC -- Từ chối --> REJ[Decision REJECTED, không trừ lượt]
  DEC -- Duyệt --> VER{Submission còn đúng version?}
  VER -- Không --> STALE[Báo xung đột, đọc lại]
  VER -- Có --> APPROVE[Ghi APPROVED và decision, chuyển A03]
```

DB: listings, revisions/media, submissions/checks/decisions. Nếu đã có bản cũ công khai, bản sửa không tự thay nó. Vi phạm yêu cầu gỡ ngay là thao tác kết thúc publication có audit; không phải công khai revision chưa duyệt.

## A03. Kích hoạt, trừ lượt, tạm ẩn, hết hạn và đăng lại

```mermaid
flowchart TD
  A([Revision đã duyệt]) --> TX[BEGIN: khóa listing, đọc command key]
  TX --> DONE{Command đã hoàn tất?}
  DONE -- Có --> RETURN[Trả cùng publication và usage]
  DONE -- Không --> CHECK[Kiểm quyền, revision approved, tài sản hợp lệ]
  CHECK --> GR[Khóa grant chưa hết hạn, ưu tiên hết hạn sớm]
  GR --> HAS{Còn lượt?}
  HAS -- Không --> WAIT[Rollback publish; giữ approved chờ quyền lợi]
  WAIT --> BUY[Mua gói hoặc chọn grant khả dụng]
  BUY --> TX
  HAS -- Có --> WRITE[Tạo publication, usage duy nhất, update counter]
  WRITE --> COMMIT[COMMIT publication ACTIVE, audit, outbox]
  COMMIT --> LIFE{Hành động hoặc thời gian}
  LIFE -- Pause --> PAUSE[PAUSED, giữ expires_at, không hoàn lượt]
  PAUSE -- Resume còn hạn --> ACTIVE[ACTIVE, không trừ thêm]
  ACTIVE --> LIFE
  LIFE -- Hết hạn hoặc gỡ --> END[EXPIRED hoặc ENDED, loại khỏi search]
  END -- Muốn đăng lại --> FRESH[Tạo lần publication mới, kiểm duyệt theo rule]
  FRESH --> A
```

Chống publish đồng thời: lock + unique + transaction, không đọc remaining rồi giảm từ client. Public query kiểm expires_at trực tiếp nên job hết hạn trễ không làm tin hết hạn xuất hiện.

## A04. Tìm quanh công ty, lọc, lưu và mở chi tiết

```mermaid
flowchart TD
  S([Người thuê nhập công ty hoặc địa chỉ]) --> G[Geocoding gợi ý vị trí]
  G --> C{Người dùng xác nhận tọa độ hợp lệ?}
  C -- Không --> INPUT[Yêu cầu chọn vị trí, không đoán ghim]
  INPUT --> S
  C -- Có --> Q[API query approved publication còn hiệu lực trong 5000 mét]
  Q --> F[Áp giá, loại, diện tích, tiện ích, phí và sort gần nhất]
  F --> R{Có kết quả?}
  R -- Không --> EMPTY[Trả empty; giữ 5 km, không tự mở rộng]
  R -- Có --> PAGE[Trả summary phân trang và dữ liệu marker có giới hạn]
  PAGE --> UI[Đồng bộ map, card, khoảng cách đường chim bay]
  UI --> ACT{Người dùng thao tác}
  ACT -- Lưu --> SAV[Upsert saved_listing theo user và listing]
  ACT -- Chi tiết --> DETAIL[Đọc lại publication và trạng thái hiện tại]
  ACT -- Lưu bộ lọc --> FILTER[saved_search, có schema version]
  ACT -- Liên hệ --> CHAT[Chuyển A05]
```

DB: property/revision geography, publications, room facets, saved/search events. Dataset lớn không trả toàn bộ marker; API clustering/bounding box phải giữ cùng điều kiện lọc với list. Tọa độ riêng tư dùng để tính khoảng cách không đồng nghĩa được public nguyên độ chính xác.

## A05. Liên hệ, chat, tệp và đã đọc

```mermaid
flowchart TD
  S([Người thuê chọn Liên hệ]) --> AUTH[API xác thực user và listing có thể liên hệ]
  AUTH --> CONV[Tìm hoặc tạo conversation theo rule chống trùng]
  CONV --> MEMBER[Thêm đúng tenant và host được phép]
  MEMBER --> MSG[Client gửi message với client_message_id]
  MSG --> VALID{Membership còn hạn và user hoạt động?}
  VALID -- Không --> DENY[Từ chối đọc hoặc gửi]
  VALID -- Có --> DUP{Đã có cùng message key?}
  DUP -- Có --> SAME[Trả message cũ]
  DUP -- Không --> FILE{Có file?}
  FILE -- Có --> SCAN[Kiểm quyền upload, quét asset, lưu attachment private]
  FILE -- Không --> STORE[TX lưu message và outbox]
  SCAN --> STORE
  STORE --> WS[Worker gửi realtime hoặc push]
  WS --> READ[Người nhận đọc, cập nhật cursor cùng conversation]
  READ --> AP[Đề xuất lịch: A06]
```

CTV được phân công không mặc nhiên trở thành thành viên hội thoại riêng A/B. Nếu cần mời vào nhóm phải có rule và sự kiện membership, không cấp quyền qua một FK assignment chung chung.

## A06. Lịch xem trực tiếp và đổi giờ có xác nhận

```mermaid
flowchart TD
  S([A hoặc B đề xuất lịch]) --> P[Appointment DIRECT, proposal version 1]
  P --> V[Kiểm room, listing, participants, giờ và quyền]
  V --> CONF[Các bên liên quan phản hồi proposal hiện hành]
  CONF --> ACT{Phản hồi}
  ACT -- Đổi giờ --> NEW[Tạo proposal version mới, bỏ hiệu lực xác nhận giờ cũ]
  NEW --> CONF
  ACT -- Hủy --> CANCEL[CANCELLED, lý do và actor, giữ lịch sử]
  ACT -- Xác nhận --> ALL{Đủ required confirmations đúng version?}
  ALL -- Chưa --> PENDING[PENDING_CONFIRMATION]
  PENDING --> CONF
  ALL -- Đủ --> CONFIRMED[TX ghi accepted proposal và CONFIRMED]
  CONFIRMED --> TIME{Buổi xem diễn ra?}
  TIME -- Hủy hoặc no-show --> EX[CANCELLED hoặc NO_SHOW có event]
  TIME -- Có ghi nhận --> OCC[OCCURRED hoặc COMPLETED, occurred_at có nguồn]
  OCC --> CARE[Chuyển chăm sóc A11]
```

DB: appointments/proposals/confirmations/events. Không tạo assignment cho lịch DIRECT. Admin tra cứu/ghi chăm sóc, không xác nhận giờ thay các bên theo luồng hiện tại.

## A07. Ứng tuyển, duyệt và lịch sẵn sàng CTV

```mermaid
flowchart TD
  S([User gửi hồ sơ ứng tuyển]) --> APP[Application SUBMITTED]
  APP --> ADM[Admin xem hồ sơ theo quyền]
  ADM --> DEC{Quyết định}
  DEC -- Cần bổ sung --> CH[CHANGES_REQUESTED]
  CH --> APP
  DEC -- Từ chối --> NO[REJECTED và lý do]
  DEC -- Duyệt --> TX[TX tạo hoặc kích hoạt collaborator linked user, code duy nhất]
  TX --> ROLE[Cấp role phù hợp, audit và thông báo]
  ROLE --> SETTINGS[CTV cập nhật khu vực, giờ sẵn sàng, ngoại lệ và ready]
  SETTINGS --> READY{Đủ tư cách và user active?}
  READY -- Có --> POOL[Được Admin xem xét phân công]
  READY -- Tạm ngừng hoặc thôi hợp tác --> BLOCK[Ngăn giao mới, xử lý các việc hiện tại có audit]
```

DB: applications, collaborators, areas, availability/exception, RBAC. Không xóa hồ sơ và assignment cũ khi ngừng hợp tác. Không tự gán CTV chỉ qua checkbox phía client.

## A08. Yêu cầu hỗ trợ, Admin giao việc, nhận/từ chối/thu hồi

```mermaid
flowchart TD
  S([Người thuê gửi nhu cầu và đồng ý liên hệ]) --> REQ[Support request OPEN]
  REQ --> CHECK[Admin đánh giá khu vực, lịch, tải việc, tư cách CTV]
  CHECK --> TX[TX khóa request, kiểm chưa có assignment hiệu lực]
  TX --> ASSIGN[Tạo assignment PENDING_ACCEPTANCE và deadlines]
  ASSIGN --> N[Outbox thông báo đúng CTV được giao]
  N --> CHOICE{CTV trả lời trong hạn?}
  CHOICE -- Nhận --> CAS[CAS đúng người, version, chưa bị thu hồi]
  CAS --> WORK[ACTIVE, lưu accepted_at]
  CHOICE -- Từ chối --> DECL[DECLINED có lý do, trả Admin điều phối]
  CHOICE -- Hết hạn --> EX[TIMED_OUT có event]
  DECL --> CHECK
  EX --> CHECK
  WORK --> ACTION{Đang thực hiện}
  ACTION -- Liên hệ --> LOG[Append contact, tiến độ và callback]
  LOG --> ACTION
  ACTION -- Admin thu hồi hoặc chuyển --> REVOKE[TX kết thúc quyền assignment cũ và tạo lần giao mới]
  REVOKE --> N
  ACTION -- Đề xuất xem --> VIEW[Chuyển A09]
  ACTION -- Gửi báo cáo --> REPORT[Chuyển A10]
```

Không mở chợ việc cho mọi CTV vì báo cáo quy định Admin giao trực tiếp. Client “nhận việc” sau revoke phải thất bại kể cả đã mở trang trước đó.

## A09. Lịch dẫn khách có Assignment

```mermaid
flowchart TD
  S([CTV từ assignment ACTIVE]) --> VALID{CTV đúng người, request và quyền còn hiệu lực?}
  VALID -- Không --> DENY[Từ chối]
  VALID -- Có --> SELECT[Chọn tin, room và host phù hợp nhu cầu khách]
  SELECT --> CREATE[Appointment ASSISTED gắn assignment và tenant của request]
  CREATE --> PROP[Proposal và confirmations theo A06]
  PROP --> RESULT{Kết quả từng lịch}
  RESULT -- Hủy hoặc đổi --> HIST[Lưu event lịch; assignment vẫn theo tiến độ riêng]
  RESULT -- Đã xem --> OCC[occurred_at, báo cáo buổi xem và evidence phù hợp]
  HIST --> MORE{Cần thêm buổi xem?}
  OCC --> MORE
  MORE -- Có --> SELECT
  MORE -- Không --> REPORT[Báo cáo tổng assignment theo A10]
```

DB: assignment 1:N appointments. Appointment và báo cáo buổi xem không nhân bản thành lịch khác ở Admin. Không tự đánh dấu thuê thành công khi chỉ có lịch COMPLETED.

## A10. Báo cáo và Admin xác minh kết quả

```mermaid
flowchart TD
  S([CTV gửi kết quả]) --> VALID[Kiểm assignment, các lịch, ghi chú và evidence]
  VALID --> SUB[TX tạo report revision bất biến, assignment PENDING_VERIFICATION]
  SUB --> ADM[Admin đối chiếu dữ liệu và bằng chứng]
  ADM --> DEC{Quyết định}
  DEC -- Cần bổ sung --> CH[Ghi verification NEEDS_CHANGES, assignment ACTIVE]
  CH --> NEXT[CTV tạo revision báo cáo mới]
  NEXT --> VALID
  DEC -- Không chấp nhận --> REJ[REJECTED có lý do; điều phối xử lý tiếp]
  DEC -- Xác minh --> TX[TX verification VERIFIED, verified outcome, kết thúc công việc]
  TX --> DONE[COMPLETED hoặc kết thúc theo kết quả có lý do]
  DONE --> NOAUTO[Không tự sinh phí môi giới, hoa hồng hay hợp đồng]
```

Phải phân biệt reported outcome/verified outcome và việc đã làm xong/kết quả có thuê được nhà. Không dùng một boolean “success” đại diện mọi nghĩa.

## A11. Chăm sóc sau buổi xem D+5

```mermaid
flowchart TD
  S([Buổi xem được ghi nhận đã diễn ra]) --> ELIG{Có occurred_at hợp lệ, không hủy trước xem?}
  ELIG -- Không --> WAIT[Không sinh task đến hạn từ scheduled_at]
  ELIG -- Có --> TASK[Upsert care task UNIQUE appointment, due theo D+5]
  TASK --> JOB[Worker đến hạn đưa vào hàng cần chăm sóc]
  JOB --> CONTACT[Nhân viên phụ trách liên hệ, ghi contact event]
  CONTACT --> ANSWER{Có kết quả rõ?}
  ANSWER -- Chưa --> RETRY[Ghi lần liên hệ, hẹn gọi lại]
  RETRY --> CONTACT
  ANSWER -- Có --> RESULT[Outcome RENTED hoặc NOT_RENTED, nguồn và người xác minh]
  RESULT --> CLOSE[Hoàn tất task, giữ lịch sử]
```

D+5 là năm ngày lịch hay 120 giờ cần cấu hình rõ ở implementation; không đổi ngầm theo timezone. Một appointment có một task chính, nhiều lần chăm sóc.

## A12. Quản lý gói và phiên bản giá/quyền lợi

```mermaid
flowchart TD
  S([Admin tạo gói]) --> DRAFT[DRAFT với audience, giá, hạn và benefits]
  DRAFT --> VALID[Kiểm price/free, quantity, period và benefit có policy]
  VALID --> PUB{Công bố?}
  PUB -- Chưa --> SAVE[Lưu nháp]
  PUB -- Có --> V[Tạo version bất biến và ACTIVE]
  V --> SOLD{Version đã có order?}
  SOLD -- Có, muốn sửa --> NEW[Tạo version mới cho giao dịch tương lai]
  SOLD -- Ngừng bán --> STOP[STOPPED, không ảnh hưởng grants đã mua]
  NEW --> V
  V --> BUY[Checkout chọn version hiện hành: A13]
```

DB: packages/versions/benefits. Quyền lợi miễn phí WELCOME_3 là campaign user unique, không tự tái cấp bằng việc Admin tạo một package cũng tên “3 lượt”.

## A13. Checkout 5 bước, QR và xác minh provider

```mermaid
flowchart TD
  A([1. Chọn gói]) --> B[2. Thông tin xuất hóa đơn]
  B --> C[3. Xác nhận: server tạo order và snapshot giá/quyền lợi/buyer]
  C --> D[4. Tạo payment attempt và QR có thời hạn]
  D --> USER[Client theo dõi trạng thái, không tự đánh dấu paid]
  D --> EVENT[Provider callback hoặc tác vụ đối soát]
  EVENT --> SIG{Chữ ký và identity provider hợp lệ?}
  SIG -- Không --> DENY[Từ chối và ghi security event phù hợp]
  SIG -- Có --> INBOX[INSERT provider event, unique event key]
  INBOX --> DUP{Event hoặc transaction đã xử lý?}
  DUP -- Có --> ACK[Trả cùng kết quả, không cấp quyền lần hai]
  DUP -- Không --> TX[BEGIN khóa order và attempt, đối chiếu mã/tiền/currency]
  TX --> MATCH{Đúng và còn điều kiện nhận?}
  MATCH -- Không --> CASE[Reconciliation case: sai lệch, đến muộn hoặc trùng]
  MATCH -- Có --> PAID[COMMIT transaction verified và order PAID, outbox activation]
  PAID --> E[5. Hiển thị thanh toán đã xác minh, chuyển A14]
  CASE --> RESOLVE[Nhân viên xử lý theo chứng cứ, không sửa qua frontend]
```

Hai event ID khác nhau có thể cùng transaction ID: cần cả hai unique. Provider call nằm ngoài DB transaction dài; khi timeout phải query provider bằng key đã cấp.

## A14. Kích hoạt gói và cấp quyền lợi đúng một lần

```mermaid
flowchart TD
  S([Order PAID có activation outbox]) --> WORKER[Worker đọc sự kiện]
  WORKER --> TX[BEGIN khóa order, kiểm verified payment]
  TX --> EXIST{Subscription và grants nguồn đã có?}
  EXIST -- Có --> REPAIR[Kiểm hoàn tất trạng thái, trả cùng quyền đã cấp]
  EXIST -- Không --> INSERT[Tạo subscription từ order item snapshot]
  INSERT --> GRANT[Grants UNIQUE source item và benefit]
  GRANT --> COMMIT[COMMIT ACTIVE, activated_at, expiry và outbox]
  TX -- Lỗi --> ERR[Giữ payment PAID; activation error và retry có giới hạn]
  ERR --> WORKER
  COMMIT --> UI[Chủ trọ thấy lượt khả dụng, có thể publish A03]
```

Retry không kéo dài thời hạn từ một activated_at mới. Nhiều worker phải cùng ra một kết quả. “Đã trả nhưng kích hoạt lỗi” là trạng thái thật cần hỗ trợ, không giấu bằng đổi payment thành pending.

## A15. Hoàn tiền và đối soát

```mermaid
flowchart TD
  S([Yêu cầu hoàn hoặc case thanh toán]) --> CHECK[Kiểm quyền, giao dịch nguồn, chính sách và số đã hoàn]
  CHECK --> ALLOW{Được phép?}
  ALLOW -- Chưa đủ chứng cứ --> NEED[Yêu cầu bổ sung hoặc từ chối có lý do]
  ALLOW -- Có --> TX[TX khóa transaction, giữ hạn mức refund và tạo request idempotent]
  TX --> CALL[Gửi provider ngoài transaction bằng refund key]
  CALL --> STATUS{Kết quả provider}
  STATUS -- Timeout --> UNKNOWN[Pending/unknown, tra cứu cùng key trước retry]
  UNKNOWN --> CALL
  STATUS -- Failed --> FAIL[Ghi thất bại, giải phóng reservation đúng rule]
  STATUS -- Completed --> DONE[TX refund COMPLETED và confirmed amount, unique provider refund]
  DONE --> ENT[Thu hồi/điều chỉnh lượt theo policy được duyệt, không xóa usage]
  DONE --> FIN[Finance đọc actual refund theo completed_at]
  FIN --> BANK[Đối soát statement, phí và net thực nhận]
```

Nếu chưa chốt refund cho lượt đã dùng: chưa bật tự động. Không coi refund REQUESTED là tiền thực tế đã hoàn. Hai request pending cũng cần giữ hạn mức để không vượt captured khi chạy đồng thời.

## A16. Yêu cầu hóa đơn dịch vụ và điều chỉnh

```mermaid
flowchart TD
  S([Order có yêu cầu hóa đơn]) --> CHECK[Kiểm billing snapshot và điều kiện phát hành]
  CHECK --> READY{Đủ điều kiện?}
  READY -- Không --> WAIT[Chờ bổ sung hoặc xác minh, không tạo chứng từ giả]
  READY -- Có --> REQ[Invoice request ELIGIBLE/SCHEDULED]
  REQ --> SEND[Worker gửi provider bằng idempotency key]
  SEND --> RESP{Kết quả}
  RESP -- Timeout --> LOOKUP[WAITING_PROVIDER, tra cứu mã request cũ]
  LOOKUP --> RESP
  RESP -- Lỗi --> CASE[FAILED có error code, xử lý và retry có kiểm soát]
  CASE --> SEND
  RESP -- Đã phát hành --> DOC[Lưu provider document id, issued_at và tệp private]
  DOC --> CHANGE{Cần điều chỉnh?}
  CHANGE -- Có --> CORR[Request điều chỉnh/thay thế liên kết chứng từ gốc]
  CORR --> CHECK
  CHANGE -- Không --> END([Hoàn tất])
```

Order/payment/invoice có FK nhưng trạng thái độc lập. Chứng từ đã phát hành không sửa/xóa trực tiếp. Điều kiện pháp lý và thời điểm phát hành cần được xác nhận riêng khi triển khai provider.

## A17. Finance và báo cáo chuyển đổi

```mermaid
flowchart TD
  S([Admin có quyền finance]) --> RANGE[Chọn kỳ và timezone rõ ràng]
  RANGE --> Q[Query verified transactions, refunds completed, settlements và catalog snapshots]
  Q --> METRIC[Gross, distinct paid orders, AOV, actual refunds và net]
  METRIC --> FEE{Có sao kê và phí thật?}
  FEE -- Không --> UNKNOWN[Thực nhận sau phí: chưa đủ dữ liệu]
  FEE -- Có --> NET[Tính net settled từ statement]
  Q --> FUNNEL[Checkout sessions/events: first purchase và conversion]
  UNKNOWN --> UI[Trả read model cho 4 tab]
  NET --> UI
  FUNNEL --> UI
  UI --> EXP{Yêu cầu xuất?}
  EXP -- Có --> AUTH[Kiểm quyền xuất/PII, tạo export task hoặc CSV và audit]
  AUTH --> FILE[File có kỳ, timezone và phạm vi quyền]
  EXP -- Không --> END([Tiếp tục xem])
```

Không ghi giao dịch từ tab Tài chính. Refund order kỳ trước phát sinh trong kỳ này phải hiện trong dòng tiền kỳ này. Báo cáo cohort riêng phải đặt tên rõ. Không có bảng `finance_totals` nhập tay làm nguồn sự thật.

## A18. Feedback của người thuê/chủ nhà và Admin

```mermaid
flowchart TD
  S([A hoặc B gửi phản hồi]) --> VALID[Kiểm category, tham chiếu thuộc quyền và attachments]
  VALID --> NEW[Tạo ticket NEW, source role, mã tiếp nhận]
  NEW --> QUEUE[Admin phân loại ưu tiên và giao phụ trách]
  QUEUE --> WORK[IN_PROGRESS, reply public hoặc internal note theo quyền]
  WORK --> NEED{Cần bổ sung?}
  NEED -- Có --> WAIT[WAITING_FOR_USER, thông báo chỉ nội dung public]
  WAIT --> USER[Người gửi bổ sung nội dung hoặc evidence]
  USER --> WORK
  NEED -- Không --> RES[RESOLVED, phản hồi kết quả và resolution cycle]
  RES --> NEXT{Người dùng phản hồi}
  NEXT -- Đánh giá xử lý --> RATE[Satisfaction theo cycle]
  NEXT -- Mở lại theo policy --> REOPEN[Event reopen, cycle mới và IN_PROGRESS]
  REOPEN --> WORK
  NEXT -- Đóng --> CLOSED[CLOSED, giữ lịch sử và quyền xem]
```

Reply nội bộ không trả trong DTO user, thông báo, export hoặc signed URL. Review công khai trải nghiệm thuê là miền khác, không tự biến mọi feedback thành review trên listing.

## A19. Quyền truy cập, xác minh hồ sơ và quản trị

```mermaid
flowchart TD
  S([Request từ mọi client]) --> TOKEN[Xác minh JWT và user status]
  TOKEN --> RBAC[Kiểm permission cho action]
  RBAC --> SCOPE[Kiểm ownership, membership hoặc assignment còn hiệu lực]
  SCOPE --> ALLOW{Được phép với object này?}
  ALLOW -- Không --> DENY[403 hoặc 404 theo policy, không trả PII]
  ALLOW -- Có --> READ{Dữ liệu nhạy cảm hoặc export?}
  READ -- Có --> AUDIT[Kiểm quyền riêng, lý do và sensitive access log]
  READ -- Không --> ACTION[Thực thi query hoặc transaction domain]
  AUDIT --> ACTION
  ACTION --> DTO[DTO allowlist theo vai trò và resource scope]
  DTO --> END([Trả response])
```

Admin có thể được cấp quyền rộng theo yêu cầu sản phẩm, nhưng không đồng nghĩa UI được đọc auth secret/DB superuser. Phân biệt quyền xem hồ sơ, khóa user, cấp admin, đọc hội thoại và xuất dữ liệu. Self-service không tự cấp vai trò đặc quyền.

## A20. Mở rộng thuê thật, đặt cọc, hợp đồng và tiền phòng

```mermaid
flowchart TD
  S([Khách yêu cầu giữ phòng]) --> TX[BEGIN khóa room hoặc allocation khoảng thuê]
  TX --> FREE{Inventory còn phù hợp?}
  FREE -- Không --> CONFLICT[Trả xung đột, không double booking]
  FREE -- Có --> HOLD[Tạo booking hold có expiry, reservation nguồn duy nhất]
  HOLD --> PAY[Xác minh cọc theo phương thức đã chốt]
  PAY --> STATE{Kết quả}
  STATE -- Hết hạn hoặc hủy --> RELEASE[TX giải phóng allocation, xử lý refund theo policy]
  STATE -- Thành công --> CONTRACT[TX ký/kích hoạt contract, chuyển allocation thay vì tạo trùng]
  CONTRACT --> IN[Nhận phòng, inventory OCCUPIED]
  IN --> BILL[Chốt chỉ số điện nước, invoice items và tổng trong TX]
  BILL --> RPAY[Ghi rental payment, allocation vào invoice; nhắc hạn qua outbox]
  RPAY --> CLOSE[Hết thuê, quyết toán, hoàn cọc và giải phóng inventory]
```

Đây là phạm vi mở rộng từ định hướng ban đầu, không tự khẳng định báo cáo 03/11 đã chốt cọc online/hợp đồng đầy đủ. Payment miền tiền phòng không trộn với tiền mua gói Dwell. Nếu chưa triển khai module này, “đã thuê” trong chăm sóc/CTV chỉ là outcome có nguồn xác minh.

## A21. Mở rộng doanh nghiệp/KCN

```mermaid
flowchart TD
  S([HR doanh nghiệp có membership hợp lệ]) --> NEED[Yêu cầu số lượng chỗ, thời gian và ngân sách]
  NEED --> MATCH[Tìm inventory theo bán kính KCN và capacity]
  MATCH --> ENOUGH{Đủ nguồn cung?}
  ENOUGH -- Không --> PART[Đề xuất phần đáp ứng hoặc cập nhật nhu cầu]
  PART --> NEED
  ENOUGH -- Có --> LOCK[TX giữ allocations phòng hoặc giường theo khoảng thời gian]
  LOCK --> AGREEMENT[Phê duyệt thỏa thuận và điều kiện thương mại]
  AGREEMENT --> ASSIGN[Phân bổ người ở với quyền HR theo doanh nghiệp]
  ASSIGN --> LIFE[Theo dõi nhận/trả chỗ, thay đổi nhân sự và billing riêng]
```

DB phase 2: enterprises/memberships, bulk requests, allocations, bed inventory nếu cần. Không cho HR xem tất cả người thuê chỉ vì có role ENTERPRISE_HR; cần tenant/enterprise scope.

## A22. Thông báo và realtime sau commit

```mermaid
flowchart TD
  S([Domain command hợp lệ]) --> TX[TX ghi dữ liệu nghiệp vụ và outbox event cùng lúc]
  TX --> COMMIT{Commit?}
  COMMIT -- Không --> ROLLBACK[Không notification thành công giả]
  COMMIT -- Có --> WORK[Worker lấy outbox theo cơ chế claim/lock]
  WORK --> DEDUPE[Upsert notification theo event và recipient]
  DEDUPE --> POLICY[Kiểm quyền hiện tại và preferences từng kênh]
  POLICY --> SEND[Gửi WebSocket, push hoặc email với delivery key]
  SEND --> OK{Gửi được?}
  OK -- Không --> RETRY[Backoff, retry/dead-letter, không lặp nghiệp vụ gốc]
  RETRY --> WORK
  OK -- Có --> MARK[Delivery completed và event processed khi đủ điều kiện]
  MARK --> USER[User đọc notification, read_at idempotent]
```

Realtime không là database thứ hai. Worker có thể xử lý lại; notification chứa summary tối thiểu, mở chi tiết phải đi qua endpoint kiểm quyền mới. Không bảo đảm exactly-once trên mạng; bảo đảm hiệu ứng nghiệp vụ idempotent và delivery có dedupe theo khả năng provider.

## A23. Đánh giá trải nghiệm thuê và phản hồi của chủ

```mermaid
flowchart TD
  S([Người thuê muốn đánh giá]) --> ELIG[API kiểm hợp đồng, người đứng tên và điều kiện đánh giá]
  ELIG --> OK{Đủ điều kiện và chưa có review?}
  OK -- Không --> DENY[Từ chối hoặc mở review hiện có theo policy sửa]
  OK -- Có --> CREATE[Tạo review PENDING, rating hợp lệ, gắn contract và reviewer]
  CREATE --> MOD[Kiểm duyệt nội dung theo quyền]
  MOD --> DEC{Kết quả}
  DEC -- Vi phạm --> HIDE[HIDDEN, ghi lý do và lịch sử]
  DEC -- Hợp lệ --> PUB[PUBLISHED, hiển thị phần được phép]
  PUB --> OWNER[Chủ hợp đồng có thể trả lời, không sửa rating của người thuê]
  OWNER --> REPLY[Lưu reply và người/thời gian; kiểm duyệt nếu policy yêu cầu]
  PUB --> REPORT[Người dùng báo cáo nội dung qua feedback A18]
```

Đây là miền `reviews` đang có trong draft, tách khỏi phản hồi Dwell và đánh giá chất lượng xử lý ticket. Không tự mở review cho mọi người đã chat/xem phòng nếu policy cũ yêu cầu hợp đồng. Nếu đợt đầu chưa có hợp đồng thật thì chưa bật review “đã thuê” như một tính năng đã xác minh.

## Độ phủ và phần chưa thể kết luận

- A01–A19, A22 bao phủ các nhóm nghiệp vụ trong báo cáo vận hành 03/11: tài khoản, A/B, CTV, dịch vụ và Admin.
- A20–A21 bao phủ định hướng hợp đồng/tiền thuê/KCN từ kiến trúc dự án, tách khỏi cam kết bản chạy đầu tiên.
- Tài khoản/settings, media, lưu tin và notifications nằm trong sơ đồ nhóm tương ứng; mỗi ô màn hình không cần một bảng hay một diagram độc lập.
- Chưa thể nói “production đáp ứng” trước khi có migration, API, quyền, job, provider integration và kiểm thử cạnh tranh. Ma trận R01–R31 chỉ ra từng nơi dữ liệu cần có để triển khai và kiểm chứng.
- Môi giới/commission, refund quyền đã sử dụng, retention và policy hóa đơn cần quyết định nghiệp vụ/provider; không giả lập là đã chốt vì sơ đồ vẽ được một mũi tên.
