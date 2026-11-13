import type { RefObject } from 'react';
import Link from 'next/link';
import { Check, CircleAlert } from '@/components/ui/icons';
import { STEPS } from './model';
import styles from './WizardProgress.module.css';
export function WizardProgress({
  step,
  summary,
  propertySummary,
  photoSummary,
  costsSummary,
  termsSummary,
  media,
  errors,
  completed,
  disabled,
  navRef,
  onGo,
}: {
  step: number;
  summary: string;
  propertySummary?: string;
  photoSummary?: string;
  costsSummary?: string;
  termsSummary?: string;
  media?: { photoCount: number; hasVideo: boolean };
  errors: Record<string, string>;
  completed: boolean[];
  disabled: boolean;
  navRef: RefObject<HTMLElement | null>;
  onGo: (step: number) => void;
}) {
  const messages = Object.values(errors).filter(Boolean);
  return (
    <div className={styles.progress}>
      <p className={styles.heading}>Tiến độ đăng tin</p>
      <p className={styles.counter}>
        <strong>{step}</strong>
        <span>trên 7 bước</span>
      </p>
      <nav ref={navRef} aria-label="Các bước đăng tin">
        <ol className={styles.steps}>
          {STEPS.map((label, index) => {
            const active = step === index + 1,
              done = completed[index] && !active;
            return (
              <li key={label}>
                <button
                  type="button"
                  aria-current={active ? 'step' : undefined}
                  data-complete={done || undefined}
                  disabled={disabled || index === 6}
                  onClick={() => onGo(index + 1)}
                >
                  <span className={styles.indicator}>
                    <span className={styles.badge}>{done ? <Check size={14} /> : index + 1}</span>
                    <span className={styles.connector} />
                  </span>
                  <span className={styles.text}>
                    <span className={styles.title}>{label}</span>
                    {active ? (
                      <span className={styles.active}>
                        <span />
                        Đang thực hiện
                      </span>
                    ) : index === 0 && step > 1 && summary ? (
                      <span className={styles.summary}>{summary}</span>
                    ) : index === 1 && propertySummary && completed[index] ? (
                      <span className={styles.summary}>{propertySummary}</span>
                    ) : index === 2 && photoSummary && completed[index] ? (
                      <span className={styles.summary}>{photoSummary}</span>
                    ) : index === 3 && costsSummary && completed[index] ? (
                      <span className={styles.summary}>{costsSummary}</span>
                    ) : index === 4 && termsSummary && completed[index] ? (
                      <span className={styles.summary}>{termsSummary}</span>
                    ) : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
      {messages.length > 0 && (
        <div className={styles.warning}>
          <p>
            <CircleAlert size={13} />
            {messages.length} trường cần sửa
          </p>
          <p>{messages[0]}</p>
        </div>
      )}
      {media && (
        <div className={styles.mediaStatus}>
          <p>
            <span>Ảnh bắt buộc</span>
            <strong data-state={media.photoCount < 5 ? 'warning' : 'ready'}>
              {media.photoCount}/5
            </strong>
          </p>
          <progress value={media.photoCount} max={5} aria-label="Tiến độ ảnh bắt buộc" />
          <p>
            <span>Video</span>
            <strong data-state={media.hasVideo ? 'ready' : 'empty'}>
              {media.hasVideo ? 'Đã chọn' : 'Chưa chọn'}
            </strong>
          </p>
        </div>
      )}
      <p className={styles.help}>
        {step === 6
          ? 'Kiểm tra lại tiền thuê và các khoản phí. Người thuê thấy đúng những gì hiển thị ở đây.'
          : step >= 3 && step <= 5
            ? 'Tin chưa được gửi duyệt. Bản nháp được lưu trên trình duyệt này.'
            : step > 1
              ? 'Bạn có thể quay lại bước 1 mà không mất dữ liệu đã nhập.'
              : 'Bạn có thể quay lại bất kỳ bước nào. Tin chỉ được gửi khi bạn xác nhận gửi duyệt.'}
      </p>
      <Link href="/landlord/guide" className={styles.guide}>
        Xem hướng dẫn đăng tin ↗
      </Link>
    </div>
  );
}
