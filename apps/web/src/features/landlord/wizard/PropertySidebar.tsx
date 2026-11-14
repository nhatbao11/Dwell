import { fullPublicLocationLabel } from '@/lib/location-label';
import { MapPin, RefreshCw, Home, Sofa, AlertTriangle } from '@/components/ui/icons';
import type { ListingDraft } from './model';
import styles from './PropertySidebar.module.css';
export function PropertySidebar({ draft: d }: { draft: ListingDraft }) {
  const rows = [
    ['Diện tích', d.area ? `${d.area} m²` : 'Chưa cung cấp'],
    ['Loại hình', d.type || 'Chưa cung cấp'],
    ['Nhà vệ sinh', d.bathroom],
    ['Bếp', d.kitchen],
    ['Nội thất', d.furnishing],
    ['Máy lạnh', d.equipment.includes('Máy lạnh') ? 'Có' : 'Chưa cung cấp'],
    ['Chỗ để xe', d.amenities.some((a) => a.startsWith('Chỗ để')) ? 'Có' : 'Chưa cung cấp'],
    [
      'Tình trạng',
      d.availability === 'now'
        ? 'Còn trống'
        : d.availability === 'date'
          ? d.availableDate
            ? `Nhận từ ${new Intl.DateTimeFormat('vi-VN').format(new Date(d.availableDate + 'T00:00:00'))}`
            : 'Chưa chọn ngày'
          : 'Linh hoạt',
    ],
  ];
  return (
    <div className={styles.cards}>
      <section>
        <div className={styles.header}>
          <h2>Xem trước tin đăng</h2>
          <span>
            <i />
            bản nháp
          </span>
        </div>
        <p className={styles.title}>{d.title || 'Tin chưa có tiêu đề'}</p>
        <p className={styles.location}>
          <MapPin size={13} />
          {fullPublicLocationLabel({ ...d, addressLine: d.address }) || 'Chưa chọn khu vực'}
        </p>
        <dl>
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value || 'Chưa cung cấp'}</dd>
            </div>
          ))}
        </dl>
        <p className={styles.note}>
          Thông tin này sẽ được hiển thị trên trang tin đăng sau khi DWELL kiểm duyệt.
        </p>
        <p className={styles.note}>
          <RefreshCw size={12} /> Cập nhật theo dữ liệu bạn nhập. Trường chưa khai hiển thị “Chưa
          cung cấp”.
        </p>
      </section>
      <section>
        <h2>Hướng dẫn khai báo</h2>
        <p className={styles.intro}>
          Thông tin càng chính xác thì người thuê càng dễ đánh giá mức độ phù hợp.
        </p>
        <ul>
          <li>
            <Home size={13} />
            Diện tích ghi theo phần sử dụng thực tế, không gồm khu vực chung.
          </li>
          <li>
            <Sofa size={13} />
            Thiết bị chỉ chọn loại bàn giao cùng căn nhà.
          </li>
          <li>
            <AlertTriangle size={13} />
            Ghi cả hạn chế: hẻm nhỏ, không thang máy, giờ giấc.
          </li>
        </ul>
        <p className={styles.note}>
          Loại hình, diện tích, nội thất và tiện ích bạn khai ở đây cũng là bộ lọc tìm kiếm.
        </p>
      </section>
    </div>
  );
}
