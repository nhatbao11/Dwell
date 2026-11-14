import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { Check, Home, Plus } from '@/components/ui/icons';
import styles from './SubmissionResult.module.css';

export function SubmissionResult({ onNew }: { onNew: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <main id="noi-dung" className={styles.page}>
      <section aria-labelledby="submission-success-title" className={styles.card}>
        <span className={styles.icon} aria-hidden="true">
          <Check size={32} strokeWidth={2.5} />
        </span>
        <h1 id="submission-success-title" ref={heading} tabIndex={-1}>
          Gửi tin thành công
        </h1>
        <p>
          Quản trị viên dự kiến sẽ xem xét tin của bạn trong vài giờ tới. Tin đạt yêu cầu sẽ được
          công khai; nếu chưa đạt, tin có thể bị từ chối hoặc yêu cầu chỉnh sửa kèm lý do.
        </p>
        <div className={styles.actions}>
          <Link href="/" className={styles.home}>
            <Home size={18} aria-hidden="true" />
            Quay về trang chủ
          </Link>
          <button type="button" onClick={onNew} className={styles.newListing}>
            <Plus size={18} aria-hidden="true" />
            Đăng tin mới
          </button>
        </div>
      </section>
    </main>
  );
}
