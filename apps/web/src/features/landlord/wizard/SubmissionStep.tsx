import { Check, Info } from '@/components/ui/icons';
import type { ListingDraft, LocalPhoto, LocalVideo } from './model';
import { validateStep, STEPS } from './model';
import styles from './SubmissionResult.module.css';
export function SubmissionStep({
  draft,
  photos,
  video,
  pending,
  mediaStatus,
  onEdit,
}: {
  draft: ListingDraft;
  photos: (LocalPhoto | null)[];
  video: LocalVideo | null;
  pending: boolean;
  mediaStatus: string;
  onEdit: (step: number) => void;
}) {
  const issues = Array.from({ length: 6 }, (_, index) => ({
    step: index + 1,
    errors: Object.values(validateStep(index + 1, draft, photos, video)),
  }));
  return (
    <div className={styles.confirmation}>
      <section className={styles.card}>
        <div className={styles.cardHeading}>
          <h2>Kiểm tra trước khi gửi</h2>
        </div>
        <div className={styles.cardBody}>
          <p className={styles.listingTitle}>{draft.title || 'Tin chưa có tiêu đề'}</p>
          <ul className={styles.checklist}>
            {issues.map((item) => (
              <li key={item.step} data-invalid={item.errors.length > 0 || undefined}>
                <Check size={15} />
                <span>
                  {STEPS[item.step - 1]}
                  {item.errors.length > 0 && <small>{item.errors[0]}</small>}
                </span>
                <button type="button" disabled={pending} onClick={() => onEdit(item.step)}>
                  Xem lại
                </button>
              </li>
            ))}
          </ul>
          <p className={styles.notice}>
            <Info size={14} />
            Tin chỉ hiển thị công khai sau khi được duyệt. Gửi tin không có nghĩa là căn nhà đã được
            xác minh thực tế.
          </p>
        </div>
      </section>
      {pending && (
        <p role="status" className={styles.uploadStatus}>
          {mediaStatus || 'Đang gửi tin đăng…'}
        </p>
      )}
    </div>
  );
}
