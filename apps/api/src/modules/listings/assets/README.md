# Danh mục và ranh giới hành chính Việt Nam

Danh mục `vietnam-administrative-units.json` gồm 34 tỉnh/thành và 3.321 phường/xã/đặc khu thuộc mô hình hai cấp; không có cấp huyện. Các trường giữ lại gồm mã, tên đầy đủ, mã tỉnh cha và tâm bản đồ. Tâm bản đồ chỉ phục vụ điều hướng, không phải vị trí căn nhà đã được chọn/xác nhận.

Nguồn: [tinhthanhpho.com Open Data](https://www.tinhthanhpho.com/en/api-docs#open-data), bản `2026.10.8`, ngày dữ liệu 06/10/2026; tải ngày 05/11/2026:

- https://www.tinhthanhpho.com/data/provinces.json
- https://www.tinhthanhpho.com/data/wards.json
- https://www.tinhthanhpho.com/data/provinces.geojson

Giấy phép: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Danh mục được rút gọn từ các trường nguồn; hình học tỉnh giữ nguyên. Metadata nguồn ranh giới được giữ trong GeoJSON, bao gồm NXB Tài nguyên Môi trường và Bản đồ Việt Nam, Cục Thống kê và `thanglequoc/vietnamese-provinces-database` (MIT).

Ranh giới phường/xã được backend tải theo tỉnh từ `https://www.tinhthanhpho.com/data/wards-{code}.geojson` khi cần, gộp request đang chạy và cache tối đa 24 giờ. Không tải toàn bộ hình học xuống trình duyệt. Nếu nguồn lỗi hoặc mã hành chính không khớp danh mục, hệ thống chặn xác nhận vị trí để thử lại.

Kiểm tra tên và quan hệ cha/con dựa trên danh mục; kiểm tra tọa độ dựa trên polygon/multipolygon, loại trừ các lỗ. Không dùng nhãn quận/phường từ dịch vụ geocoding để suy ra đơn vị mới. Ranh giới số và dữ liệu đường/số nhà có thể chưa đầy đủ; không có bảo đảm xác minh sự tồn tại của mọi số nhà thực tế.
