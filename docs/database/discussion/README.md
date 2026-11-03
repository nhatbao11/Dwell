# Thảo luận thiết kế database DWELL

Bản review ngày 03/11/2026 theo báo cáo vận hành người dùng cung cấp và nguồn trong repository. **Chưa chạy SQL, chưa thay schema Supabase, chưa nối Web vào DB.**

Đọc theo thứ tự:

1. [Đánh giá 26 bảng hiện tại, 31 rule và các quyết định](01-review-and-decisions.md).
2. [Mô hình đề xuất, ERD, danh mục bảng, transaction và test invariants](02-proposed-model.md).
3. [23 activity diagrams: luồng thuận, nhánh lỗi, quyền và retry](03-activity-diagrams.md).

Kết luận: giữ nền identity/RBAC, property/room, PostGIS và giao tiếp của draft; bổ sung miền listing lifecycle/credits, commerce/payment/invoice, CTV/assignment và lịch có proposal/confirmation. Không xóa bản SQL cũ; không coi danh sách bảng là migration đã kiểm chứng.

Tên bảng trong đề xuất là mô hình logic. Cần chốt các quyết định nghiệp vụ còn mở trong chính báo cáo, đối chiếu metadata live rồi mới viết migration có thứ tự và plan chuyển dữ liệu.
