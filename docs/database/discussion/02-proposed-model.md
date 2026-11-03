# Mô hình DB đề xuất để thảo luận

Đọc cùng [đánh giá/rule](01-review-and-decisions.md) và [activity diagrams](03-activity-diagrams.md). Đây là thiết kế logic; không có lệnh tạo/xóa bảng và chưa áp dụng lên Supabase. Các tên bảng dưới đây là tên đề xuất, không phải danh sách bảng đang tồn tại.

## Hướng thiết kế

Dùng một PostgreSQL/PostGIS và NestJS modular API; chưa cần microservices hoặc DB riêng cho từng vai trò. Web, Mobile và Admin gọi `/api/v1/...`; dữ liệu gốc duy nhất, truy vấn/DTO theo quyền. Chia module bằng ranh giới nghiệp vụ, không tạo “bảng admin”, “bảng khách”, “bảng CTV” sao chép cùng một lịch hẹn.

Ba nguyên tắc quyết định cấu trúc:

1. **Tách đối tượng khỏi lần xử lý:** listing khác revision/submission/publication; package khác version/order/subscription; assignment khác appointment/report. Giữ được lịch sử và xử lý retry.
2. **Snapshot các cam kết:** nội dung đã duyệt, giá/quyền lợi đã bán, phí được công khai và người nhận hóa đơn không được đổi theo dữ liệu hiện tại.
3. **Trạng thái tổng hợp có nguồn chứng minh:** paid dựa vào payment xác minh; số lượt dựa grant/usage; verified outcome dựa decision; tài chính query giao dịch, không nhập số tổng thủ công.

## Quy ước chung

- UUID là PK nội bộ; `code` có UNIQUE dùng hiển thị USR/LST/CTV/ASG/ORD. Không sinh mã bằng `MAX(code)+1`; dùng sequence hoặc cơ chế sinh mã có unique/retry. UUID không thay kiểm tra quyền.
- Tên `snake_case`; mọi bảng mutable có `created_at`, `updated_at`, `version` để cập nhật có điều kiện khi cần. Event có `occurred_at` và `recorded_at` nếu nguồn ngoài có thể đến trễ.
- Tiền VND `numeric(18,0)`; đơn giá đo đếm/quantity có scale riêng; `currency` bắt buộc. Không dùng float cho tiền. API phải quy định serialization decimal nhất quán.
- Giờ `timestamptz`, hiển thị Asia/Ho_Chi_Minh; ngày bắt đầu/đến hạn dùng `date` khi nghĩa là ngày lịch. Lịch sẵn sàng lưu giờ địa phương + timezone, không biến thành UTC cố định cho mọi tuần.
- Trạng thái hữu hạn dùng CHECK hoặc enum quản lý bằng migration; loại nghiệp vụ có thể thêm bằng catalog. FK và CHECK cho cấu trúc; API transaction kiểm tra state transition và quyền. Không giả vờ CHECK xuyên bảng là đủ.
- JSONB cho snapshot bất biến/filter có `schema_version` và validation; không giấu room/user/order FK trong JSON. Mã tham chiếu nhà cung cấp UNIQUE theo provider/environment.
- Tài liệu/media lưu storage key, loại/MIME/size/hash/scan status; private signed URL theo quyền, không public URL cố định cho hồ sơ/CCCD/bằng chứng/chat.
- Không hard-delete order, grant, usage, publication, payment và quyết định kiểm duyệt. Quy trình ẩn danh/retention dữ liệu cá nhân tách khỏi audit tài chính; thời hạn cụ thể cần chính sách đã duyệt.

## Sơ đồ quan hệ các chuỗi lõi

Đây là ERD chọn các quan hệ chính; danh mục chi tiết phía dưới có các bảng sự kiện, quyền, media và cấu hình phụ.

```mermaid
erDiagram
  users ||--o{ user_roles : has
  roles ||--o{ user_roles : grants
  roles ||--o{ role_permissions : permits
  permissions ||--o{ role_permissions : defines
  users ||--o{ properties : owns
  properties ||--o{ rooms : contains
  rooms ||--o{ listings : advertises
  listings ||--o{ listing_revisions : versions
  listing_revisions ||--o{ listing_submissions : submits
  listing_submissions ||--o{ moderation_decisions : receives
  listing_revisions ||--o{ listing_publications : publishes
  users ||--o{ entitlement_grants : receives
  entitlement_grants ||--o{ entitlement_usages : spends
  listing_publications ||--o| entitlement_usages : consumes
  service_packages ||--o{ service_package_versions : versions
  service_orders ||--|{ service_order_items : contains
  service_package_versions ||--o{ service_order_items : snapshots
  service_orders ||--o{ payment_attempts : tries
  service_orders ||--o{ subscriptions : activates
  subscriptions ||--o{ entitlement_grants : grants
  payment_attempts ||--o{ payment_transactions : verifies
  payment_transactions ||--o{ refunds : refunds
  service_orders ||--o{ service_invoice_requests : invoices
  users ||--o{ collaborators : qualifies
  users ||--o{ rental_support_requests : requests
  rental_support_requests ||--o{ assignments : dispatches
  collaborators ||--o{ assignments : handles
  assignments ||--o{ assignment_reports : reports
  assignments o|--o{ viewing_appointments : assists
  rooms ||--o{ viewing_appointments : visits
  viewing_appointments ||--o{ appointment_proposals : proposes
  appointment_proposals ||--o{ appointment_confirmations : confirms
  viewing_appointments ||--o| appointment_care_tasks : follows
  users ||--o{ feedback_tickets : opens
  feedback_tickets ||--o{ feedback_replies : discusses
```

`listing_publications → entitlement_usages` là 0..1 trong giai đoạn chuyển trạng thái; publication ACTIVE bắt buộc có usage đã commit. Grant miễn phí không cần subscription, nhưng cần nguồn campaign có unique. Quan hệ tới Assignment là tùy chọn; lịch DIRECT không tạo Assignment rỗng.

## Danh mục bảng và ràng buộc quan trọng

### 1. Identity, vai trò, quyền và hồ sơ

| Bảng                                                     | Cột/quan hệ chính                                            | Ràng buộc / lý do                                                                                               |
| -------------------------------------------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `users`                                                  | id, code, full_name, status, avatar_asset_id, deactivated_at | Một người dùng nghiệp vụ; không copy hồ sơ theo vai trò                                                         |
| `auth_identities`                                        | user_id, provider, subject                                   | UNIQUE(provider, subject); provider cụ thể và một identity chính có thể thu gọn vào users ở MVP                 |
| `roles`, `permissions`, `user_roles`, `role_permissions` | Giữ cấu trúc draft; thêm grant/revoke actor, reason          | Seed TENANT/LANDLORD/ADMIN/ENTERPRISE_HR/COLLABORATOR; quyền CTV còn phụ thuộc approval và assignment           |
| `user_contacts`                                          | user_id, type, normalized_value, verified_at                 | Chuẩn hóa email/điện thoại; UNIQUE theo chính sách identity; không coi is_verified chung là đã xác minh mọi thứ |
| `verification_requests`                                  | user_id, kind, status, reviewer_id, decision_at              | Mỗi loại xác minh có lịch sử/evidence; không thu thêm PII không cần thiết                                       |
| `property_memberships`                                   | property_id, user_id, scoped_role, valid_from/until          | Quyền quản lý/đăng tin thay chủ; không gán một user thành LANDLORD là tự quản lý mọi property                   |
| `user_preferences`                                       | user_id, locale/timezone, notification settings              | Một bản ghi/user; phần sở thích không đặt chung với bảng quyền                                                  |

Nếu chọn Supabase Auth: token/refresh/password do auth provider quản lý, NestJS xác minh issuer/audience/signature và map subject → user. Nếu tự làm NestJS auth: mới bổ sung credentials, refresh-token hashes, devices, revocation. **Không triển khai hai kho xác thực song song.**

### 2. Tài sản, vị trí, chi phí và media

| Bảng                          | Cột/quan hệ chính                                                                | Ràng buộc / lý do                                                                                                   |
| ----------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `properties`                  | owner_user_id, address, location, geocode_source/confirmed_at, privacy_precision | Giữ lat/lng WGS84 + geometry sinh từ tọa độ; GiST geography cho mét. Quyền xem địa chỉ đầy đủ khác địa chỉ hiển thị |
| `rooms`                       | property_id, room_number, type, area, capacity, physical_status                  | UNIQUE(property_id, room_number); phòng/căn cụ thể là đơn vị inventory của bản đầu                                  |
| `room_terms`                  | room_id, lease_min_months, move_in_from, rules, version                          | Điều kiện hiện tại là nguồn soạn tin; khi gửi duyệt phải snapshot                                                   |
| `room_costs`                  | room_id, kind, unit, amount, calculation_mode, note                              | Mode FIXED/METERED/UNKNOWN/INCLUDED; amount NULL khi chưa rõ, không tự coi là 0                                     |
| `amenities`, `room_amenities` | amenity_code, room_id, value                                                     | Các bộ lọc quan trọng có kiểu/index; JSON chỉ cho mô tả mở rộng                                                     |
| `media_assets`, `room_media`  | storage_key, owner_id, media metadata; room_id, asset_id, sort_order             | Kiểm MIME/size/quét trước khi READY; video duration và ảnh đếm từ asset hợp lệ, không từ tên file                   |
| `industrial_zones`            | Giữ tọa độ/KCN                                                                   | Mục tiêu tìm kiếm, không thay dữ liệu geocoding công ty                                                             |

**Không ép tạo tọa độ giả cho bản nháp.** Có thể lưu draft chưa geocode trong listing draft; điều kiện publish yêu cầu location xác nhận hợp lệ. Kiểm tra map phải dùng vị trí của revision/publication đã được duyệt; nếu property tọa độ đổi mà tin cũ vẫn active thì cần duyệt revision mới hoặc gỡ publication cũ, không tự dịch ghim của bản đã duyệt.

### 3. Tin đăng, kiểm duyệt và công khai

| Bảng                     | Cột/quan hệ chính                                                                                 | Ràng buộc / lý do                                                                                                |
| ------------------------ | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `listings`               | room_id, owner_user_id, code, draft_revision_id, active_publication_id, archived_at               | Danh tính tin ổn định; con trỏ phải tham chiếu revision/publication của chính listing qua composite FK           |
| `listing_revisions`      | listing_id, revision_no, payload_schema_version, title, description, location/cost/terms snapshot | UNIQUE(listing_id, revision_no); revision đã submit không sửa trực tiếp, thay đổi tạo revision mới               |
| `listing_revision_media` | revision_id, asset_id, sort_order, cover                                                          | Snapshot danh sách ảnh/video, FK media READY khi submit/publish                                                  |
| `listing_submissions`    | revision_id, submitted_by, submitted_at, status                                                   | Lần gửi duyệt cụ thể; pending unique/revision; status SUBMITTED/CHANGES_REQUESTED/REJECTED/APPROVED/WITHDRAWN    |
| `moderation_checks`      | submission_id, group_code, result, note, checked_by                                               | UNIQUE(submission_id, group_code); 6 nhóm theo màn hình, thiếu nhóm không approve                                |
| `moderation_decisions`   | submission_id, decision, reason, actor_id, at                                                     | Không overwrite lịch sử; final decision phải tham chiếu đúng version, reject stale update                        |
| `listing_publications`   | listing_id, revision_id, submission_id, starts_at, expires_at, status, ended_reason               | Một lần kích hoạt = một đơn vị trừ lượt; status ACTIVE/PAUSED/EXPIRED/ENDED; unique một live publication/listing |

Các con trỏ vòng được thêm FK sau khi tạo các bảng; không nhân đôi title/price rồi cố đồng bộ bằng frontend. Có thể dùng view `public_listing_search` để query chỉ publication ACTIVE, chưa hết hạn, revision approved và inventory được phép hiển thị.

**Tách APPROVED và PUBLISHED.** Nếu vừa approve nhưng hết lượt, lưu APPROVED_WAITING_ENTITLEMENT ở workflow/read model, publication chưa ACTIVE. Không giả đã đăng thành công và không trừ số dư âm. Việc mua thêm lượt có thể retry cùng lệnh publish với idempotency key.

Quy tắc ảnh tối thiểu/video và 6 checklist lấy từ cấu hình kiểm duyệt versioned. Bản mẫu có video 29 giây so yêu cầu 30 giây: phải bị cảnh báo hoặc trả sửa theo rule chốt, không tự bỏ qua vì được gắn nhãn demo.

### 4. Gói, lượt và công khai nguyên tử

| Bảng                       | Cột/quan hệ chính                                                                                      | Ràng buộc / lý do                                                                                                              |
| -------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `service_packages`         | code, audience, category, status                                                                       | Danh tính sản phẩm; DRAFT/ACTIVE/STOPPED; ngừng bán không xóa quyền đã mua                                                     |
| `service_package_versions` | package_id, version_no, price, currency, validity_days, effective_from                                 | UNIQUE(package_id,version_no); version đã được bán bất biến                                                                    |
| `package_version_benefits` | package_version_id, benefit_code, quantity, publication_days, conditions                               | Listing credits là benefit hiện hành; benefit khác chỉ kích hoạt khi có policy, không tự bán dịch vụ môi giới                  |
| `subscriptions`            | user_id, order_item_id, package_version_id, activated_at, expires_at, status                           | UNIQUE(order_item_id); paid nhưng activation lỗi có thể pending, quyền chưa được cấp                                           |
| `entitlement_grants`       | user_id, benefit_code, quantity, consumed_count, valid_from, expires_at, subscription_id/campaign_code | quantity>0; 0≤consumed_count≤quantity; nguồn subscription+benefit unique; campaign+user+benefit unique khi campaign có giá trị |
| `entitlement_usages`       | grant_id, publication_id, quantity, idempotency_key, created_at                                        | UNIQUE(publication_id) cho một lượt/tin; không tính một retry là lượt mới                                                      |
| `entitlement_adjustments`  | grant_id, delta, kind, source_ref, actor_id, reason                                                    | Bút toán bổ sung/thu hồi/đảo có nguồn duy nhất; không xóa usage để làm đẹp số dư                                               |

Ba lượt miễn phí: grant nguồn `WELCOME_3`, quantity=3, user_id duy nhất theo campaign, hết hạn NULL nếu chính sách miễn phí không giới hạn. Thời điểm cấp được chọn trong implementation theo lifecycle tài khoản/role; invariant “một lần/User ID” không đổi.

Chọn grant sắp hết hạn trước, bỏ grant chưa tới hạn/đã hết hạn/thu hồi. Có `consumed_count` để CAS/khóa nhanh nhưng **ledger là căn cứ truy vết**; update counter và insert usage cùng transaction. Nếu dùng adjustment, công thức available gồm adjustment đã áp dụng và luôn được kiểm tra dưới lock; không chỉ CHECK consumed_count rồi bỏ qua thu hồi.

```text
BEGIN
  khóa listing, submission được duyệt; kiểm tra revision và người có quyền
  lookup publication bằng command idempotency key; nếu có trả cùng kết quả
  khóa grant khả dụng theo thứ tự hết hạn; kiểm tra lại remaining và thời hạn
  tạo publication với thời hạn hiển thị snapshot (hiện tại 30 ngày)
  tạo usage UNIQUE(publication_id), cập nhật consumed_count/available dưới lock
  kích hoạt publication, cập nhật con trỏ listing, ghi outbox + audit
COMMIT
```

Mọi nhánh lỗi rollback cả publication và usage. Deadlock/serialization failure retry có giới hạn với cùng idempotency key. Một tin đã hết hạn công khai lại là publication mới và tiêu lượt mới; resume cùng publication không kéo dài expires_at và không trừ lần hai. **Nếu muốn gia hạn/đăng lại trước hạn, cần định nghĩa thao tác riêng, không dùng nút pause/resume để gia hạn miễn phí.**

### 5. Checkout, thanh toán và hóa đơn dịch vụ Dwell

| Bảng                                     | Cột/quan hệ chính                                                                          | Ràng buộc / lý do                                                                                           |
| ---------------------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `checkout_sessions`                      | user_id, selected_package_version_id, current_step, expires_at, consent                    | Mã phiên riêng cho phễu; bước chưa tạo order không giả thành order                                          |
| `checkout_events`                        | session_id, event_id, event_name, occurred_at, source                                      | UNIQUE(event_id); server xác thực các bước tài chính, client click chỉ là telemetry                         |
| `billing_profiles`                       | user_id, buyer_type, tax/address fields, consent                                           | Thông tin lưu cho lần sau nếu được phép, quyền truy cập hạn chế                                             |
| `service_orders`                         | buyer_id, checkout_session_id, code, total, currency, status, expires_at, billing_snapshot | UNIQUE(checkout_session_id) khi mỗi checkout có một order; snapshot không đổi theo profile sau mua          |
| `service_order_items`                    | order_id, package_version_id, quantity, unit_price, benefits_snapshot                      | Tổng order = tổng items trong transaction; bản đầu giới hạn một gói/order nếu UI chỉ hỗ trợ vậy             |
| `payment_attempts`                       | order_id, provider, provider_session_id, expected_amount, currency, expires_at, status     | Một order có thể nhiều lần thử; idempotency key tạo QR; unique provider/session                             |
| `provider_events`                        | provider, environment, event_id, payload_hash, received_at, processing_status              | UNIQUE(provider,environment,event_id); kiểm chữ ký trước khi nhận nghiệp vụ, payload có retention/redaction |
| `payment_transactions`                   | attempt_id, provider_transaction_id, verified_amount, currency, verified_at, status        | UNIQUE(provider,environment,transaction_id); khóa order để không ghi nhận hai lần thanh toán cho một đơn    |
| `payment_reconciliation_cases`           | order_id/transaction_id, issue_code, status, assignee_id, resolution                       | Sai tiền/mã/trùng/lỗi activation là case có lịch sử; không nhấn “đã thu” là tự verified                     |
| `refunds`                                | transaction_id, requested_amount, confirmed_amount, provider_refund_id, status             | Nhiều lần hoàn một phần; sum confirmed ≤ captured dưới lock; chỉ completed mới trừ thu ròng                 |
| `settlement_batches`, `settlement_lines` | provider_statement_ref, transaction/refund refs, fee, net, settled_at                      | Thu nhập sau phí dựa statement thật; chưa có statement → NULL/unknown                                       |
| `service_invoice_requests`               | order_id, billing_snapshot, eligibility_status, issuance_status, due_at                    | Một request gốc/order theo policy, retry dùng cùng request; không gọi là hóa đơn đã phát hành               |
| `service_invoice_documents`              | request_id, provider_doc_id, document_type, issued_at, original_document_id, storage_key   | Unique provider/document, gốc/điều chỉnh/thay thế nối chuỗi, bất biến                                       |
| `invoice_provider_attempts`              | request_id, command_key, request_status, provider_response_ref                             | Timeout là UNKNOWN/PENDING_CHECK, tra cứu provider trước retry để tránh phát hành hai lần                   |

**Độc lập ba trạng thái:** order/payment đã xác minh; subscription/grants đã kích hoạt; invoice đã phát hành. Một lỗi cấp lượt không đảo thành “chưa thanh toán”; một hóa đơn chưa phát hành không phủ nhận tiền đã thu. Refund không xóa giao dịch gốc.

Thanh toán đến sau khi QR/order hết hạn phải đưa reconciliation case; không tự bỏ khoản tiền và cũng không tự cấp quyền nếu policy chưa cho phép. Thanh toán thứ hai cho đơn đã paid ghi nhận duplicate/overpayment case, không cấp thêm subscription.

Invoice eligibility và thời điểm phát hành cần adapter/policy đã chốt với nhà cung cấp; không hard-code mốc 2 giờ từ số liệu UI thành nghĩa vụ pháp lý.

### 6. Chat, lịch xem và chăm sóc

| Bảng                                                | Cột/quan hệ chính                                                                                                           | Ràng buộc / lý do                                                                                      |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `conversations`, `conversation_members`, `messages` | Giữ draft; thêm status, role-in-context, joined/left, last_read_message_id                                                  | Chỉ current member có quyền gửi/đọc; read cursor phải là message cùng conversation                     |
| `message_attachments`                               | message_id, asset_id                                                                                                        | Tệp private, DTO không trả trực tiếp storage key cho người không có quyền                              |
| `viewing_appointments`                              | room_id, listing_id, tenant_id, host_user_id, conversation_id, assignment_id nullable, origin, status, accepted_proposal_id | Composite FK chống listing/room lệch; origin ASSISTED bắt buộc assignment; khách trùng support request |
| `appointment_participants`                          | appointment_id, user_id, participant_role, required_confirmation                                                            | Tenant/host/CTV có thể tham gia; không đồng nghĩa ai tham gia cũng thấy nội dung chat riêng            |
| `appointment_proposals`                             | appointment_id, revision_no, proposed_by, starts_at, ends_at, expires_at                                                    | UNIQUE(appointment_id,revision_no), ends>starts; giữ proposal cũ                                       |
| `appointment_confirmations`                         | proposal_id, participant_id, status, confirmed_at                                                                           | UNIQUE(proposal_id,participant_id); xác nhận giờ cũ không áp dụng giờ mới                              |
| `appointment_events`                                | appointment_id, actor, before/after, reason                                                                                 | Hủy/đổi giờ/đã diễn ra/no-show có lịch sử; Admin không giả chữ ký xác nhận của A/B                     |
| `appointment_care_tasks`                            | appointment_id UNIQUE, occurred_at, due_at, assignee_id, state, outcome                                                     | D+5 từ lúc buổi xem thực sự diễn ra; scheduled_at đi qua không đủ bằng chứng                           |
| `appointment_care_events`                           | task_id, actor, channel, note, next_contact_at, outcome                                                                     | Nhân viên gọi nhiều lần vẫn một task; outcome UNKNOWN/RENTED/NOT_RENTED khác lịch COMPLETED            |

`SCHEDULED` là nhãn suy từ confirmed và giờ sắp tới; không cần lưu “hôm nay” vào DB. Đề xuất đổi giờ dùng version+CAS; required parties xác nhận lại. Không tự CANCELLED assignment chỉ vì appointment CANCELLED.

### 7. Nhu cầu, CTV và phân công

| Bảng                                                   | Cột/quan hệ chính                                                                         | Ràng buộc / lý do                                                                                   |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `collaborator_applications`                            | applicant_user_id, profile snapshot, status, reviewer, decision                           | DRAFT/SUBMITTED/CHANGES_REQUESTED/APPROVED/REJECTED; chỉ ứng viên và người duyệt xem                |
| `collaborators`                                        | user_id UNIQUE, code UNIQUE, approval_status, ready, activated_at                         | Tư cách CTV độc lập trạng thái tài khoản; user suspended luôn chặn truy cập                         |
| `collaborator_service_areas`                           | collaborator_id, administrative area / geometry                                           | Phân vùng có cấu trúc, không chỉ chuỗi quận không kiểm soát                                         |
| `collaborator_availability`, `availability_exceptions` | weekday/local times/timezone, date exceptions                                             | Kiểm tra overlap; “ready” không thay lịch; nghỉ đột xuất được lưu riêng                             |
| `rental_support_requests`                              | tenant_id, area/center, budget range, filters, desired_move_in, contact consent/status    | Budget min≤max; consent timestamp/version; chưa có phí môi giới mặc định                            |
| `assignments`                                          | support_request_id, collaborator_id, assigned_by, deadlines, state, accepted_at, ended_at | Partial unique một assignment đang hiệu lực/request nếu policy một người phụ trách; lưu lần giao cũ |
| `assignment_events`, `assignment_contacts`             | assignment_id, actor, before/after/reason; contact kind/time/callback                     | Không overwrite lần liên hệ cuối; không lưu thừa toàn bộ PII vào event                              |
| `assignment_reports`                                   | assignment_id, revision_no, reported_outcome, submitted_at, supersedes_id                 | UNIQUE(assignment_id,revision_no); bản đã gửi bất biến; sửa = revision mới                          |
| `report_evidence`                                      | report_id, asset_id, purpose                                                              | Quyền private, thời hạn theo mục đích hỗ trợ                                                        |
| `report_verifications`                                 | report_id, decision, verified_outcome, reviewer_id, reason                                | Quyết định có version, approve/reject/request changes; CTV không tự verified                        |

Chống đọc sai scope: CTV chỉ thấy assignment của mình, đúng trạng thái còn được phép; số điện thoại lấy qua endpoint có policy, **không copy sang bảng public profile của khách**. Thu hồi/chuyển giao phải chặn request sau đó và bỏ các token URL dữ liệu nhạy cảm có thể thu hồi; không chỉ ẩn card phía UI. Access log ghi lần xem thông tin nhạy cảm.

Không chỉ dùng một status “Không hoàn thành”: lưu trạng thái kết thúc và reason/outcome riêng (declined, timed_out, cancelled_by_admin, customer_no_need, unsuitable…). Một job COMPLETED với kết quả NOT_RENTED vẫn có thể là công việc được thực hiện đúng; báo cáo UI phải phân biệt chất lượng thực thi và kết quả thuê.

### 8. Phản hồi, tài liệu, lưu tin và vận hành chung

| Bảng                                                                   | Thay đổi đề xuất                                                                                                                                                                         |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `feedback_tickets`                                                     | source_role, category catalog, priority, assignee, status, expected_resolution, resolved/closed timestamps                                                                               |
| `feedback_replies`, `feedback_events`                                  | Reply public/internal, sự kiện chuyển trạng thái/assign/reopen tách khỏi nội dung trao đổi; API user lọc internal bằng allowlist                                                         |
| `feedback_attachments`, `feedback_links`                               | Tệp private; references dùng cột FK listing/order/payment/appointment/assignment/report_user, CHECK đúng loại; nếu liên kết nhiều nguồn dùng một dòng/nguồn, không dùng text ID không FK |
| `feedback_satisfaction`                                                | UNIQUE(ticket_id, resolution_cycle); rating/check range; reopen tạo cycle mới theo policy                                                                                                |
| `saved_listings`                                                       | UNIQUE(user_id, listing_id); nếu muốn “lưu phòng” giữ saved_rooms riêng, không đổi nghĩa lịch sử lặng lẽ                                                                                 |
| `saved_searches`, `search_events`                                      | Bộ lọc được lưu chủ động khác lượt tìm; search schema_version, confirmed center/radius, no precise workplace retention by default without purpose                                        |
| `notifications`, `notification_preferences`, `notification_deliveries` | Nội dung từng user, opt-in, dedupe event/user/channel; delivery attempt không phải notification mới                                                                                      |
| `outbox_events`                                                        | Aggregate id/version, event_type, payload version, available_at, processed_at; unique business event key, ghi cùng transaction nghiệp vụ                                                 |
| `idempotency_requests`                                                 | UNIQUE(actor_id, operation, key), request_hash, result reference, expiry; reuse key khác payload → reject                                                                                |
| `audit_logs`, `sensitive_access_logs`                                  | Actor/role/context/resource/reason/before-after redacted, timestamp; app không có UPDATE/DELETE; quyền đọc riêng                                                                         |

Một audit tổng quát không thay bảng domain events có FK: events cần query nghiệp vụ, audit phục vụ kiểm toán. Tránh mọi entity FK đa hình chỉ là `(type,id)` khi cần DB bảo đảm tồn tại.

### 9. Thuê/cọc/hợp đồng và B2B: giữ đường mở, không bắt đợt đầu

- Giữ `bookings`, `rental_contracts`, `monthly_invoices`, `invoice_items` ở miền **rental operations**. Đặt tên payment miền này là `rental_payments` nếu cùng DB có service payments, migration rename phải có mapping rõ.
- Nếu chỉ thuê ngay một phòng: khóa room và cập nhật trạng thái có điều kiện trong mọi đường booking/contract. Nếu đặt trước theo kỳ, dùng `room_allocations(room_id, period tstzrange/daterange, kind, source, status)` làm nguồn tranh chấp chung; exclusion `room_id WITH =, period WITH &&` cho trạng thái hiệu lực, cần btree_gist. Không để booking và contract tạo hai allocation chồng cho cùng lần thuê: chuyển cùng allocation/source khi ký hợp đồng.
- `contract_members` nếu đồng thuê; `meter_readings` và invoice snapshots nếu vận hành điện nước; chuyển phòng tạo lịch sử allocation, không sửa room_id của hợp đồng cũ cho mất dấu.
- `rental_invoice_items` có unit/quantity/rounding policy và amount snapshot; invoice total được kiểm trong transaction; credit note/void/partial payment nếu policy có, không giả mọi refund là xóa hóa đơn.
- B2B phase 2 thêm `enterprises`, `enterprise_memberships`, `workforce_housing_requests`, `housing_request_allocations`, `industrial_zone_partnerships`, `job_housing_packages`. Quota giường cần bed inventory/allocation, không biến mỗi giường thành một phòng giả. Commission/receivables chỉ thêm khi chính sách môi giới đã chốt.

## Các state machine cần dùng chung giữa API, job và UI

| Đối tượng     | Chuyển chính và nhánh                                                                                                                     |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Submission    | SUBMITTED → APPROVED / REJECTED / CHANGES_REQUESTED; bản sửa tạo revision/submission mới                                                  |
| Publication   | Chưa có → ACTIVE → PAUSED → ACTIVE trong cùng expires_at; ACTIVE/PAUSED → EXPIRED/ENDED; đăng lại tạo publication mới                     |
| Order/payment | PENDING → VERIFIED / EXPIRED / CANCELLED; VERIFYING/RECONCILIATION là bước xử lý; refund là đối tượng riêng                               |
| Subscription  | PENDING_ACTIVATION → ACTIVE → EXPIRED/REVOKED; activation lỗi có retry state, không thay payment truth                                    |
| Assignment    | PENDING_ACCEPTANCE → ACTIVE → PENDING_VERIFICATION → COMPLETED; decline/timeout/cancel kết thúc lần giao; yêu cầu sửa báo cáo quay ACTIVE |
| Appointment   | PROPOSED/PENDING_CONFIRMATION → CONFIRMED → OCCURRED/COMPLETED; đổi giờ tạo proposal; CANCELLED/NO_SHOW có reason                         |
| Report        | SUBMITTED → NEEDS_CHANGES / VERIFIED / REJECTED; bổ sung tạo revision                                                                     |
| Feedback      | NEW → IN_PROGRESS ↔ WAITING_FOR_USER → RESOLVED → CLOSED; reopen có event và cycle mới                                                    |
| E-invoice     | INELIGIBLE → ELIGIBLE/SCHEDULED → SENDING → WAITING_PROVIDER → ISSUED / FAILED; timeout không tự FAILED để phát lại                       |

Không đổi enum giữa các feature tùy ý. `@dwell/types` chứa DTO/enum API; DB snake_case map ở API. State labels tiếng Việt là trình bày, không là khóa nghiệp vụ trong DB.

## Ràng buộc, index và phép thử cần có

| Invariant                          | Cơ chế cần có                                                                 | Ca kiểm thử bắt buộc                                                      |
| ---------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| 3 lượt một lần/user                | unique campaign/user; insert conflict xử lý idempotent                        | Hai worker cấp đồng thời, bỏ/bật role, đăng nhập thiết bị khác            |
| Một publish một lượt               | Unique usage/publication, grant lock + publication transaction                | Hai Admin approve/retry cùng key, hết lượt, rollback giữa chừng           |
| Không approve bản đã đổi           | Revision bất biến, submission/version CAS                                     | Owner sửa trong lúc Admin đang mở checklist                               |
| Search không lộ draft/hết hạn      | Query publication window + approved revision + scope; GiST geography          | Tin vừa expire, paused, không tọa độ, đúng biên 5000m, không kết quả      |
| Payment không cấp trùng            | Provider event unique + transaction unique + order lock + source grant unique | Duplicate event ID, cùng transaction khác event ID, out-of-order, timeout |
| Số tiền không bị cộng hai lần      | Verify amount/currency/reference; financial ledger immutable                  | Sai VND/amount/reference, late payment, double payment                    |
| Refund không vượt captured         | Lock transaction, sum completed/refund reservations                           | Hai lệnh hoàn đồng thời, một pending, callback trùng                      |
| Assignment không giao hai người    | Partial unique active/request + lock + version                                | Admin giao đồng thời, CTV nhận sau thu hồi/quá hạn                        |
| Lịch xác nhận đúng giờ             | Confirmations FK proposal, CAS accepted version                               | Hai bên confirm proposal cũ sau reschedule                                |
| CTV không thấy khách đã bị thu hồi | Scope qua current assignment/user status, no stale UI auth                    | API direct object IDs, signed file URL, suspended user                    |
| Internal note không lộ             | Separate response projection and permissions                                  | User ticket detail/export không chứa internal note, PII của người khác    |
| Notification không mất sau commit  | Outbox trong transaction, worker idempotent                                   | Commit xong worker chết, queue retry, gửi realtime thất bại               |

Index ưu tiên truy vấn thực: listings/publications status+expiry+id, geography GiST, orders buyer/created_at, attempts order, grants user/benefit/expiry, assignment collaborator/state/deadline, appointment participant/time, message conversation/created_at/id, ticket assignee/status/priority/time. Kiểm tra EXPLAIN trên dữ liệu gần production; không cam kết độ trễ cố định chỉ vì đã có GiST.

## Tài chính đọc gì để không “có bảng mà sai số”

| Chỉ số                       | Nguồn/thời điểm                                                                                                            |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Doanh số thanh toán xác minh | Sum captured/verified của order hợp lệ, lọc `verified_at`; một order tính một lần, xử lý overpayment riêng                 |
| Đơn đã thanh toán            | Distinct service_order_id đáp ứng rule payment, không đếm số webhook                                                       |
| AOV                          | Doanh số / số order, empty → NULL/“—”, tiền làm tròn chỉ khi hiển thị                                                      |
| Hoàn tiền                    | Refund COMPLETED theo `completed_at`; không chỉ refund gắn các order mua trong kỳ                                          |
| Thu ròng dòng tiền kỳ        | Verified receipts trong kỳ − actual refunds trong kỳ, kể cả refund order kỳ trước                                          |
| Phân tích cohort order       | Có thể phân tích net theo nhóm order mua trong kỳ, nhưng phải đặt tên khác cash-flow trong kỳ                              |
| Thực nhận sau phí            | Settlement statement + fees thật; chưa có là unknown, không lấy gross và gắn phí=0                                         |
| Chuyển đổi                   | Checkout session/events với rule từng bước, cửa sổ attribution rõ; không suy từ order vì bước đầu chưa có order            |
| Khách mua lại                | First verified payment trước đầu kỳ; thống kê khách theo gói dùng lịch sử thật, không dùng tỷ lệ ước lượng trong HTML demo |
| Doanh thu kế toán            | Chưa suy ra từ các chỉ số trên; cần chính sách ghi nhận đã duyệt                                                           |

Đây là điểm thiết kế **cần khác bản HTML demo** khi triển khai thật: demo lấy refund trên cohort paid và có tỷ lệ repeat theo công thức giả lập; production phải lấy event giao dịch và first purchase thật. Giữ giao diện không có nghĩa sao chép công thức minh họa thành nghiệp vụ thật.

## Tài liệu kỹ thuật đối chiếu

- Giới hạn của CHECK, FOREIGN KEY, UNIQUE và exclusion constraint được đối chiếu với [PostgreSQL — Constraints](https://www.postgresql.org/docs/16/ddl-constraints.html). Rule xuyên bảng cần mô hình quan hệ và giao dịch phù hợp, không dùng CHECK gọi query khác để giả lập tính toàn vẹn.
- Tìm 5 km dùng geography để khoảng cách mang đơn vị mét; geometry 4326 dùng đơn vị hệ tọa độ, không truyền 5000 và coi đó là mét. Xem [PostGIS — ST_DWithin](https://postgis.net/docs/ST_DWithin.html). Chọn sphere/spheroid nhất quán giữa filter và distance; điểm đúng sát biên có thể khác thuật toán Haversine demo.
