import { Eye, LockKeyhole, CircleAlert, Check } from '@/components/ui/icons';
import {
  validateStep,
  STEPS,
  REVIEW_STEP,
  type ListingDraft,
  type LocalPhoto,
  type LocalVideo,
} from './model';
import base from './PropertySidebar.module.css';
import styles from './ReviewSidebar.module.css';
export function ReviewSidebar({
  draft: d,
  photos,
  video,
  onEdit,
}: {
  draft: ListingDraft;
  photos: (LocalPhoto | null)[];
  video: LocalVideo | null;
  onEdit: (step: number) => void;
}) {
  const missingFees = d.fees.filter((f) => f.mode === 'UNKNOWN');
  const issues = Array.from({ length: REVIEW_STEP - 1 }, (_, i) => ({
    step: i + 1,
    errors: Object.values(validateStep(i + 1, d, photos, video)),
  })).filter((item) => item.errors.length);
  return (
    <div className={`${base.cards} ${styles.cards}`}>
      <section>
        <h2>Thông tin nào sẽ công khai?</h2>
        <h3 className={styles.public}>
          <Eye size={13} />
          Công khai
        </h3>
        <ul className={styles.info}>
          <li>Loại hình</li>
          <li>Phường/Xã và Tỉnh/Thành</li>
          <li>Tiền thuê và các khoản phí</li>
          <li>Điều kiện thuê và ngày vào ở</li>
          <li>Tiêu đề, mô tả, hình ảnh</li>
          <li>Tên người đăng{d.contactName ? `: ${d.contactName}` : ''}</li>
        </ul>
        <div className={styles.private}>
          <h3>
            <LockKeyhole size={13} />
            Không công khai
          </h3>
          <ul className={styles.info}>
            <li>Số nhà, tên đường</li>
            <li>Số điện thoại đầy đủ</li>
            <li>Email liên hệ</li>
          </ul>
        </div>
      </section>
      <section>
        <h2>Kiểm tra trước khi gửi</h2>
        {issues.map((item) => (
          <div className={styles.issue} key={item.step}>
            <CircleAlert size={15} />
            <div>
              <strong>{STEPS[item.step - 1]}</strong>
              <p>{item.errors[0]}</p>
              <button type="button" onClick={() => onEdit(item.step)}>
                Bổ sung ở bước {item.step}
              </button>
            </div>
          </div>
        ))}
        {missingFees.length > 0 && (
          <div className={styles.issue}>
            <CircleAlert size={15} />
            <div>
              <strong>
                {missingFees.map((f) => f.name || 'Khoản phí khác').join(', ')} chưa cung cấp
              </strong>
              <p>Người thuê sẽ thấy “Chưa cung cấp” và có thể hỏi lại.</p>
              <button type="button" onClick={() => onEdit(4)}>
                Bổ sung phí
              </button>
            </div>
          </div>
        )}
        {!issues.length && !missingFees.length && (
          <p className={styles.ready}>
            <Check size={15} />
            Đã đủ thông tin cho các bước 1–4.
          </p>
        )}
        <p className={styles.note}>
          {issues.length
            ? 'Bổ sung các thông tin bắt buộc trước khi gửi tin.'
            : missingFees.length
              ? 'Các khoản phí chưa cung cấp không chặn việc gửi tin.'
              : 'Kiểm tra lại thông tin liên hệ và xác nhận ở bên trái trước khi tiếp tục.'}
        </p>
      </section>
    </div>
  );
}
