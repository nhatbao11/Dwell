import { ArrowUpRight } from '@/components/ui/icons';
import type { ListingDraft, LocalPhoto } from './model';
import { fixedPreview } from './model';
import { formatAmount } from './CostsStep';
import styles from './PropertySidebar.module.css';
import terms from './TermsSidebar.module.css';
export function TermsSidebar({
  draft: d,
  photo,
  onPreview,
}: {
  draft: ListingDraft;
  photo?: LocalPhoto | null;
  onPreview: () => void;
}) {
  const rows = [
    [
      'Nhận phòng',
      d.availability === 'now'
        ? 'Ngay'
        : d.availability === 'date'
          ? d.availableDate
            ? new Intl.DateTimeFormat('vi-VN').format(new Date(`${d.availableDate}T00:00:00`))
            : ''
          : 'Linh hoạt',
    ],
    ['Thuê tối thiểu', d.minLease ? `${d.minLease} tháng` : ''],
    ['Hợp đồng', d.contractMonths ? `${d.contractMonths} tháng` : ''],
    ['Số người tối đa', d.maxTenants ? `${d.maxTenants} người` : ''],
    ['Giờ giấc', d.curfew === 'Có quy định giờ giấc' ? 'Có quy định' : 'Tự do'],
    ['Thú cưng', d.pets === 'Cần trao đổi trước' ? 'Cần trao đổi' : d.pets],
    ['Nấu ăn', d.cooking],
    ['Báo trước khi trả phòng', /^\d+$/.test(d.noticeDays) ? `${d.noticeDays} ngày` : d.noticeDays],
    ['Khách đến thăm', d.visitors],
  ];
  return (
    <div className={`${styles.cards} ${terms.cards}`}>
      <section>
        <div className={styles.header}>
          <h2>Xem trước tin đăng</h2>
          <span>
            <i />
            bản nháp
          </span>
        </div>
        <div className={terms.listing}>
          {photo && (
            <div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.src} alt="Ảnh đại diện căn nhà" />
            </div>
          )}
          <div>
            <p>{d.title || 'Tin chưa có tiêu đề'}</p>
            <span>{[d.ward, d.province].filter(Boolean).join(', ') || 'Chưa chọn khu vực'}</span>
          </div>
        </div>
        <p className={terms.rent}>
          {d.rent ? `${formatAmount(d.rent)} đ` : 'Chưa cung cấp'}
          <span>/tháng</span>
        </p>
        <h3>Điều kiện thuê</h3>
        <dl>
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd className={!value ? terms.unknown : undefined}>{value || 'Chưa cung cấp'}</dd>
            </div>
          ))}
        </dl>
        <div className={terms.total}>
          <span>
            Chi phí cố định
            <br />
            đã biết
          </span>
          <strong>{d.rent ? `${formatAmount(String(fixedPreview(d)))} đ` : 'Chưa cung cấp'}</strong>
        </div>
        <p className={terms.note}>
          Thông tin này sẽ được hiển thị trên trang tin đăng sau khi DWELL kiểm duyệt.
        </p>
        <button type="button" onClick={onPreview} className={terms.preview}>
          Mở bản xem trước đầy đủ <ArrowUpRight size={12} />
        </button>
      </section>
      <section>
        <h2>Về thời hạn hợp đồng</h2>
        <p className={terms.intro}>
          Điều kiện ở bước này là dự kiến của chủ nhà. Hợp đồng ký kết và quy định pháp luật quyết
          định quyền và nghĩa vụ của hai bên.
        </p>
        <p className={terms.contractNote}>
          DWELL không xác nhận điều kiện nào là đã thoả thuận với người thuê.
        </p>
      </section>
    </div>
  );
}
