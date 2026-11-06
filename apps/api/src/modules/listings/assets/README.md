# Danh mục và ranh giới hành chính Việt Nam

Danh mục `vietnam-administrative-units.json` gồm 34 tỉnh/thành và 3.321 phường/xã/đặc khu thuộc mô hình hai cấp; không có cấp huyện. Các trường giữ lại gồm mã, tên đầy đủ, mã tỉnh cha và tâm bản đồ. Tâm bản đồ chỉ phục vụ điều hướng, không phải vị trí căn nhà đã được chọn/xác nhận.

Nguồn: [tinhthanhpho.com Open Data](https://www.tinhthanhpho.com/en/api-docs#open-data), bản `2026.10.8`, ngày dữ liệu 06/10/2026; tải ngày 05/11/2026:

- https://www.tinhthanhpho.com/data/provinces.json
- https://www.tinhthanhpho.com/data/wards.json
- https://www.tinhthanhpho.com/data/provinces.geojson
- https://www.tinhthanhpho.com/data/wards-{code}.geojson cho từng mã tỉnh

Giấy phép: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Danh mục được rút gọn từ các trường nguồn; hình học tỉnh giữ nguyên. Metadata nguồn ranh giới được giữ trong GeoJSON, bao gồm NXB Tài nguyên Môi trường và Bản đồ Việt Nam, Cục Thống kê và `thanglequoc/vietnamese-provinces-database` (MIT).

Ranh giới phường/xã được lưu trong `wards/{code}.geojson.gz`, đóng gói cùng artifact API và giải nén từng tỉnh khi dùng. Dữ liệu đã đọc được giữ trong cache tiến trình; trình duyệt không tải polygon. Vì vậy xác nhận ghim và gửi tin không phụ thuộc tình trạng của website nguồn lúc chạy. Khi cập nhật phiên bản dữ liệu, phải thay đồng thời danh mục, ranh giới tỉnh và đủ 34 tệp ranh giới phường rồi chạy test đối chiếu mã.

Kiểm tra tên và quan hệ cha/con dựa trên danh mục; kiểm tra tọa độ dựa trên polygon/multipolygon, loại trừ các lỗ. Không dùng nhãn quận/phường từ dịch vụ geocoding để suy ra đơn vị mới. Ranh giới số và dữ liệu đường/số nhà có thể chưa đầy đủ; không có bảo đảm xác minh sự tồn tại của mọi số nhà thực tế.
