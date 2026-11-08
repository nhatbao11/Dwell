---
name: dwell-architecture
description: >-
  Áp dụng kiến trúc và nghiệp vụ riêng của Dwell khi thiết kế hoặc triển khai tính năng
  Backend, Web, Mobile, API hay cơ sở dữ liệu. Dùng skill này cho thay đổi liên quan domain
  thuê trọ, tin đăng, người dùng, đặt lịch, hợp đồng, hóa đơn, địa lý hoặc KCN; không dùng
  cho tác vụ hạ tầng hay chỉnh sửa cơ học không cần quyết định nghiệp vụ.
---

# Dwell Architecture

Giữ thay đổi phù hợp với kiến trúc Dwell mà không biến ý tưởng sản phẩm hoặc roadmap thành
chức năng đã tồn tại. Không coi nội dung mô tả trong skill này là schema hay API contract.

## Nguồn sự thật

Trước khi thiết kế hoặc sửa code, đọc nguồn áp dụng cho đúng phạm vi:

1. Yêu cầu hiện tại của người dùng và `AGENTS.md` ở root.
2. `AGENTS.md` gần file sẽ sửa nhất, gồm `apps/api/AGENTS.md`, `apps/web/AGENTS.md` hoặc
   `apps/mobile/AGENTS.md` khi làm việc trong ứng dụng tương ứng.
3. Trạng thái triển khai trong code và test hiện tại.
4. Với database: `apps/api/prisma/schema.prisma` cùng các migration liên quan. Migration đã
   áp dụng là lịch sử bất biến; không sửa migration cũ.
5. Với API: controller, DTO, interceptor/filter, test và tài liệu OpenAPI được sinh từ code.
6. Với shared contract: phần thực sự được các consumer sử dụng trong `packages/types`.
7. README và tài liệu thiết kế chỉ là nguồn bổ trợ. Tầm nhìn Phase 2 hoặc mô tả roadmap
   không chứng minh rằng model, endpoint hay workflow đã được triển khai.

Nếu các nguồn xung đột, không âm thầm ghép chúng thành một thiết kế mới. Nêu rõ xung đột.
Đối với thay đổi bảo trì, giữ hành vi đã được code và test xác nhận. Đối với tính năng mới,
chỉ hiện thực phần người dùng yêu cầu; hỏi lại nếu việc chọn một hướng sẽ thay đổi đáng kể
domain hoặc contract công khai.

## Các bất biến cần bảo toàn

- Nghiệp vụ lõi nằm trong REST API độc lập dưới `/api/v1`; Web và Mobile là client ngang
  hàng, không đưa business logic chỉ phục vụ riêng Next.js vào lõi hệ thống.
- Payload danh sách phải hữu hạn và có phân trang. Giữ đúng casing và envelope đang được
  API cùng consumer sử dụng; không phát minh một response shape khác từ ví dụ tài liệu.
- Xác thực dùng access token và refresh token theo cơ chế hiện có. Không giả định OTP SMS,
  social login hoặc phương thức khác đã tồn tại nếu repo chưa triển khai.
- Phân quyền phải dựa trên mô hình role hiện có và kiểm tra ownership ở server. Không giả
  định mỗi user chỉ có một role, cũng không thêm role roadmap vào code hiện hành.
- Tìm kiếm vị trí dùng PostGIS và thứ tự tọa độ `longitude, latitude`. Property và thực thể
  địa lý mới phải có chiến lược index và truy vấn bán kính phù hợp; không chỉ lọc bằng hai
  cột số thực trong application memory.
- Đặt giữ phòng, chuyển trạng thái phòng, hợp đồng, hóa đơn và thanh toán phải chống cạnh
  tranh bằng transaction cùng conditional write/constraint phù hợp. Một lần đọc rồi update
  riêng rẽ không đủ để ngăn double-booking.
- Dữ liệu nhạy cảm, khóa lưu trữ, password hash và thông tin định danh không được lộ trong
  response hoặc client bundle.
- Tác vụ chậm hay cần retry như email, xử lý media và notification phải đi qua cơ chế nền
  hiện có khi tính chất công việc yêu cầu; không block request chính.

## Cách làm việc với domain

Trước khi đề xuất model, endpoint hoặc workflow:

1. Tìm model, migration, module, DTO, shared type và test liên quan.
2. Phân loại từng khái niệm là `implemented`, `requested change`, hay `roadmap`.
3. Bám theo tên và quan hệ đang tồn tại. Không tự tạo các field như `User.role`, model như
   `RentalContract`, `MonthlyInvoice`, `IndustrialZone`, hoặc capability như SMS OTP,
   VietQR và push notification chỉ vì chúng hợp lý về mặt sản phẩm.
4. Khi thêm feature, mô tả rõ migration, API contract, authorization, concurrency và ảnh
   hưởng đến cả Web/Mobile nếu có.
5. Cập nhật test và tài liệu nguồn sự thật trong cùng thay đổi khi contract thực sự đổi.

## Ranh giới Phase 1 và Phase 2

Phase 1 tập trung kết nối người thuê và chủ trọ. Phase 2 mở rộng sang doanh nghiệp, KCN và
combo chỗ ở - việc làm. Phase 2 là định hướng sản phẩm trừ khi code, migration và test hiện
tại chứng minh một phần cụ thể đã triển khai. Không dùng định hướng Phase 2 để tự ý thêm
`ENTERPRISE_HR`, bảng doanh nghiệp, yêu cầu chỗ ở theo lô hay quy trình tuyển dụng.

Khi người dùng yêu cầu thiết kế mới cho Phase 2, trình bày nó như target design và chỉ rõ
điểm khác với current state trước khi triển khai.
