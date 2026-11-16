import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { Check, Home, Plus } from '@/components/ui/icons';
import styles from './SubmissionResult.module.css';

export interface SubmissionResultProps {
  title?: string;
  description?: string;
  homeHref?: string;
  homeLabel?: string;
  newLabel?: string;
  onNew: () => void;
}

export function SubmissionResult({
  title = 'Gửi tin thành công',
  description = 'Tin của bạn đang chờ duyệt và sẽ hiển thị sau khi được chấp thuận.',
  homeHref = '/',
  homeLabel = 'Quay về trang chủ',
  newLabel = 'Đăng tin mới',
  onNew,
}: SubmissionResultProps) {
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
          {title}
        </h1>
        <p>{description}</p>
        <div className={styles.actions}>
          <Link href={homeHref} className={styles.home}>
            <Home size={18} aria-hidden="true" />
            {homeLabel}
          </Link>
          <button type="button" onClick={onNew} className={styles.newListing}>
            <Plus size={18} aria-hidden="true" />
            {newLabel}
          </button>
        </div>
      </section>
    </main>
  );
}
