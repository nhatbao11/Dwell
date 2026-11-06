# Trang chi tiết tin cho thuê

Trang `/rooms/:id` đọc REST API `/api/v1/rentals/:id`, chỉ hiển thị tin công khai còn hiệu lực. Không đưa thông tin của bản nháp hoặc revision chưa công khai vào trang.

## Bố cục

Theo ảnh tham chiếu mới nhất: ảnh chính ở cột trái (468 px trên desktop); bốn ảnh bên phải cao hơn (568 px). Bộ lọc ảnh nằm dưới toàn bộ cụm ảnh, chú thích ở phía phải. Hàng thông số ở đầu cột nội dung ngang với đầu thẻ giá thuê bên phải. Bên dưới là chi phí, cọc, điều kiện thuê, mô tả, tiện ích và khu vực. Yêu cầu khác của chủ nhà nằm trong một hàng cuối bảng điều kiện thuê. Ô tổng chi phí giải thích các khoản đã cộng/chưa tính, tách riêng tiền cọc. Giữ icon cụ thể cho mọi tiện ích; không thay dữ liệu thật bằng các giá trị minh họa trong ảnh. Mobile chuyển ảnh nhỏ thành hàng bên dưới ảnh chính.

Khi chọn khu vực ảnh, gallery dùng một khung lớn chiếm toàn bộ chiều rộng và giữ nguyên chiều cao để tránh nhảy bố cục. Ảnh dọc được hiển thị đầy đủ ở giữa khung; khu vực có nhiều ảnh có nút trước/sau và bộ đếm riêng. Giữ ảnh cũ đến khi ảnh mới tải xong, rồi chuyển mờ trong 300 ms; tôn trọng thiết lập giảm chuyển động của thiết bị.

Ảnh chính sử dụng đúng ảnh bìa của revision đã công khai. Gallery hỗ trợ phóng to, bàn phím trái/phải, lọc ảnh, mở video và đóng bằng Escape. Tiện ích nhận cả mã chuẩn và tên tiếng Việt được nhập trong wizard. Toàn bộ 22 lựa chọn tiện ích/trang thiết bị hiện có đều có icon cụ thể (camera, PCCC, giặt phơi, giường, nệm, tủ, tủ lạnh, hút mùi, sân thượng...). Không dùng dấu tick thay icon. Test đọc trực tiếp danh sách lựa chọn trong wizard để phát hiện thiếu icon khi thêm tiện ích mới.

## Dữ liệu có thật

- Tiền thuê, phí, cọc, diện tích, nội thất, sức chứa, thời hạn tối thiểu, mô tả, tiện ích và quy định lấy từ snapshot công khai.
- Gác lửng chỉ hiển thị nếu người đăng đã khai báo, không suy số phòng ngủ từ tiêu đề.
- Người đăng lấy tên/tư cách từ snapshot; số điện thoại chỉ trả dạng che một phần. Tháng tham gia và số tin công khai còn hiệu lực lấy từ database.
- Không trả số điện thoại đầy đủ, địa chỉ chi tiết hay tọa độ chính xác trong response công khai hiện tại.
- Tin khác cùng khu vực dùng API thật. Nếu không có tin, hiển thị trạng thái trống.
- Khách chưa đăng nhập lưu tạm bản tóm tắt công khai trên trình duyệt. Tài khoản TENANT đồng bộ lựa chọn qua `/api/v1/tenant/saved/listings`; khi đăng nhập, các mục khách hợp lệ được nhập vào tài khoản. Không lưu contact, địa chỉ chi tiết, gallery hay payload chi tiết. Danh sách API chỉ trả tin còn công khai và phòng `AVAILABLE`; giá/phí lấy từ summary hiện tại. Xem [luồng lưu tin và tìm kiếm](backend/11-tenant-saved.md).

## Phần chưa có dữ liệu/chức năng

| Phần giao diện                                        | Tình trạng                                                                                                  |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Số phòng ngủ                                          | Wizard/schema chưa có trường riêng; hiển thị Chưa cung cấp nếu không có mô tả gác lửng                      |
| Kỳ thanh toán tiền thuê                               | Chưa có trường nghiệp vụ riêng; không tự suy từ giá thuê hằng tháng                                         |
| Nhận khách nước ngoài                                 | Chưa có trường riêng; hiển thị Chưa có thông tin                                                            |
| Điều kiện hoàn cọc, ngày nhận phòng, một số khoản phí | Có trường nhập nhưng tùy từng tin có thể chưa khai báo                                                      |
| Ảnh khu vực/bản đồ công khai                          | Response hiện chưa cung cấp; không dùng ảnh stock thay dữ liệu thật                                         |
| Xác minh thực địa                                     | Chưa có dữ liệu xác minh; duyệt nội dung không được gắn thành nhãn xác minh                                 |
| Liên hệ, mở đầy đủ điện thoại, hội thoại              | Chưa có API tương ứng. Nút liên hệ báo rõ chưa khả dụng, không mở hội thoại mẫu                             |
| Báo cáo tin                                           | Chưa có API xử lý phản hồi thật; nút báo cáo thông báo chưa khả dụng, không đưa người dùng sang dữ liệu mẫu |

Giữ nguyên số tiền người đăng đã nhập. Tin `6ccc93d2-a9f9-4959-b6bd-579f7789b79a` đang khai phí Internet `99.999.100.000 đ/tháng`, nên tổng cố định lớn tương ứng; không tự sửa số liệu để giống mẫu thiết kế.

## Kiểm tra

- `npm run typecheck --workspace=@dwell/web`
- `npm test --workspace=@dwell/web`
- `npm run build --workspace=@dwell/api`
- `node --test apps/api/tests/public-listing-detail.test.mjs`
- `node apps/web/tests/room-detail-live.browser.mjs` khi API/Web chạy ở 4000/3001. Kiểm tra chỉ đọc tin công khai hiện có, không tự tạo/duyệt/công khai tin.

Kiểm tra trình duyệt bao gồm bộ lọc dưới gallery và căn hàng thông số/thẻ giá thuê, gallery/video, lưu thật qua reload, chia sẻ, trạng thái liên hệ và không tràn ngang ở 375/768/1024/1440 px.

Khung xem lớn dùng lớp nền trắng dịu 94% và làm mờ nhẹ trang phía sau: ảnh/video lớn phía trên, dải ảnh nhỏ và video chung bên dưới. Video có ảnh đại diện và nút phát; nút trước/sau duyệt liên tục qua cả ảnh lẫn video. Desktop giới hạn theo viewport, mobile toàn màn hình; ảnh/video hiển thị đầy đủ ở giữa, dừng video khi đổi sang ảnh hoặc đóng thư viện.

Khung xem khóa cuộn trang phía sau; đóng bằng Escape, nút đóng hoặc bấm ngoài khung trên desktop. Dải ảnh/video căn giữa và tự cuộn tới mục đang xem. Điện thoại hỗ trợ vuốt ngang để đổi ảnh; giữ thao tác điều khiển video gốc. Nút điều khiển có trạng thái focus khi dùng bàn phím và bố cục chừa vùng an toàn trên thiết bị.

Nút Video trong bộ lọc hiển thị video ngay trong khung gallery trên trang, giữ nguyên kích thước như lọc khu vực ảnh. Chỉ nút “Xem video lớn” mới mở dialog và tạm dừng video trong trang.
