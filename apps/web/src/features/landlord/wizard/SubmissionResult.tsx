import { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { OwnerListing } from '@dwell/types';
import {
  Check,
  ArrowRight,
  ArrowUpRight,
  CircleAlert,
  Send,
  RefreshCw,
} from '@/components/ui/icons';
import { ownerRequest } from '../data/listings.client';
import { useToast } from '@/components/providers/ToastProvider';
import { StateBadge } from '../components/DashboardUI';
import { STEPS, fixedPreview, type LocalPhoto } from './model';
import { formatAmount } from './CostsStep';
import layout from './StepOne.module.css';
import progress from './WizardProgress.module.css';
import styles from './SubmissionResult.module.css';
export function SubmissionResult({
  initialListing,
  receivedAt,
  photo,
  photoCount,
  onNew,
}: {
  initialListing: OwnerListing;
  receivedAt: string | null;
  photo?: LocalPhoto | null;
  photoCount: number;
  onNew: () => void;
}) {
  const { notify } = useToast();
  const [listing, setListing] = useState(initialListing);
  const [refreshing, setRefreshing] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const refreshLock = useRef(false);
  const [error, setError] = useState('');
  const d = listing.draft;
  const approved = listing.moderationStatus === 'approved' && listing.canPublish;
  const published = listing.state === 'published' && !approved;
  const listingsStatus = approved ? 'approved' : published ? 'published' : 'pending';
  const pending = listing.moderationStatus === 'pending';
  const processing = ['processing', 'uploading'].includes(listing.moderationStatus);
  const canEdit = pending || (['draft', 'hidden'].includes(listing.state) && !processing);
  const statusTime = receivedAt || listing.updatedAt;
  const validDate = Number.isFinite(Date.parse(statusTime));
  const time = validDate
    ? new Intl.DateTimeFormat('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(statusTime))
    : '';
  const date = validDate
    ? new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }).format(
        new Date(statusTime),
      )
    : '';
  const unknown = d.fees.filter((f) => f.mode === 'UNKNOWN').map((f) => f.name || 'Khoản phí khác');
  const summaries = [
    [d.type, d.ward, d.province].filter(Boolean).join(', '),
    [d.area ? `${d.area} m²` : '', d.furnishing].filter(Boolean).join(', '),
    `${photoCount} ảnh`,
    d.rent
      ? `${formatAmount(String(fixedPreview(d)))} đ chi phí cố định`
      : 'Chưa cung cấp tiền thuê',
    `Tối thiểu ${d.minLease} tháng`,
    'Đã xác nhận thông tin',
  ];
  async function refresh() {
    if (refreshLock.current) return;
    refreshLock.current = true;
    setRefreshing(true);
    setError('');
    try {
      const response = await ownerRequest<OwnerListing>(`/${listing.id}`);
      if (response.data) setListing(response.data);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Không cập nhật được trạng thái.';
      setError(message);
      notify({
        id: 'wizard-status-error',
        tone: 'error',
        message: 'Không tải được trạng thái tin.',
      });
    } finally {
      refreshLock.current = false;
      setRefreshing(false);
    }
  }
  async function publish() {
    if (publishing || !approved) return;
    setPublishing(true);
    setError('');
    try {
      const response = await ownerRequest<OwnerListing>(`/${listing.id}/publish`, 'POST', {
        version: listing.version,
        renew: false,
      });
      if (response.data) setListing(response.data);
      notify({ message: 'Đã công khai tin trong 30 ngày.' });
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Không thể công khai tin.';
      setError(message);
      notify({ id: 'wizard-publish-error', tone: 'error', message: 'Chưa công khai được tin.' });
    } finally {
      setPublishing(false);
    }
  }
  // Reload editing so server version and processed media are fetched afresh.
  const editHref = `/landlord/listings/new?edit=${encodeURIComponent(listing.id)}&step=6`;
  return (
    <div className={layout.page}>
      <header className="border-b border-navy bg-navy text-white">
        <div className={layout.headerInner}>
          <div className="flex items-center gap-4">
            <Link href="/landlord">
              <Image
                src="/brand/logo-reverse.png"
                alt="DWELL — Tổng quan chủ nhà"
                width={88}
                height={40}
                className="h-[30px] w-auto"
              />
            </Link>
            <span className="border-l border-white/25 pl-4 text-sm text-white/80">
              Đăng tin cho thuê
            </span>
          </div>
          <div className={styles.headerActions}>
            {time && (
              <span>
                <Send size={13} />
                {receivedAt ? 'Đã gửi lúc' : 'Cập nhật lúc'} {time}
              </span>
            )}
            <Link href="/landlord" className={styles.dashboard}>
              Về bảng điều khiển
            </Link>
          </div>
        </div>
      </header>
      <div className={layout.body}>
        <aside className={layout.rail}>
          <p className={styles.completeLabel}>Hoàn tất 7 trên 7 bước</p>
          <p className={styles.sentLabel}>
            <Check size={16} />
            Đã gửi tin
          </p>
          <nav aria-label="Các bước đăng tin">
            <ol className={styles.steps}>
              {STEPS.map((label, i) => (
                <li key={label}>
                  <span className={styles.stepDot} data-active={i === 6 || undefined}>
                    <Check size={13} />
                  </span>
                  <div>
                    <strong>{label}</strong>
                    <p>
                      {i === 6
                        ? published
                          ? 'Đã hiển thị công khai'
                          : approved
                            ? 'Đã duyệt, chờ công khai'
                            : pending
                              ? 'Đang chờ duyệt'
                              : processing
                                ? 'Đang xử lý'
                                : 'Cần kiểm tra trạng thái'
                        : summaries[i]}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </nav>
          <p className={styles.railNote}>
            {approved
              ? 'Tin đã được duyệt. Bạn chủ động công khai để bắt đầu thời hạn hiển thị và sử dụng lượt đăng.'
              : processing
                ? 'Tin đã được tiếp nhận. Chờ hệ thống xử lý ảnh/video trước khi chỉnh sửa.'
                : 'Bạn có thể theo dõi trạng thái trong Tin đăng của tôi. Nội dung chỉnh sửa cần được kiểm tra lại.'}
          </p>
          <Link href="/landlord/guide" className={progress.guide}>
            Xem hướng dẫn đăng tin ↗
          </Link>
        </aside>
        <div className={layout.content}>
          <main id="noi-dung" className={layout.main}>
            <div className={styles.successHeading}>
              <span>
                <Check size={18} />
              </span>
              <div>
                <h1>
                  {published
                    ? 'Tin đang hiển thị công khai'
                    : approved
                      ? 'Tin đã được DWELL phê duyệt'
                      : 'Đã gửi tin để duyệt'}
                </h1>
                <p>
                  {receivedAt && time
                    ? `Chúng tôi đã nhận tin đăng của bạn lúc ${time} ngày ${date}.`
                    : time
                      ? `Trạng thái được cập nhật lúc ${time} ngày ${date}.`
                      : 'Tin đăng đã được hệ thống tiếp nhận.'}
                </p>
              </div>
            </div>
            <section className={styles.card}>
              <div className={styles.cardBody}>
                <div className={styles.statusRow}>
                  <span>Trạng thái hiện tại</span>
                  <div className={styles.statusActions}>
                    <StateBadge state={listing.state} />
                    <button
                      type="button"
                      className={styles.refresh}
                      disabled={refreshing}
                      aria-label="Cập nhật trạng thái"
                      title={refreshing ? 'Đang cập nhật…' : 'Cập nhật trạng thái'}
                      onClick={refresh}
                    >
                      <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
                    </button>
                  </div>
                </div>
                <p className={styles.statusDescription}>
                  {published
                    ? 'Tin đã được duyệt và hiển thị công khai.'
                    : approved
                      ? 'Tin đã đạt kiểm duyệt. Bấm “Công khai tin” để bắt đầu thời hạn hiển thị 30 ngày và sử dụng một lượt đăng.'
                      : processing
                        ? 'Tin đã được tiếp nhận. Hệ thống đang xử lý ảnh/video trước khi chuyển sang hàng chờ duyệt; tin chưa công khai và chưa được xác minh thực tế.'
                        : pending
                          ? 'Tin chưa hiển thị công khai và chưa được xác minh thực tế. Theo dõi thông báo khi trạng thái thay đổi.'
                          : listing.reason ||
                            'Kiểm tra trạng thái và hướng dẫn xử lý trong Tin đăng của tôi.'}
                </p>
                {error && (
                  <p role="alert" className={styles.error}>
                    {error}
                  </p>
                )}
              </div>
            </section>
            <section className={styles.card}>
              <div className={styles.cardHeading}>
                <h2>Tiến trình</h2>
              </div>
              <ol className={styles.timeline}>
                <li data-state="done">
                  <span>
                    <Check size={13} />
                  </span>
                  <div>
                    <div className={styles.timelineHeading}>
                      <strong>Đã gửi tin</strong>
                      <small>{receivedAt && time ? `${date} lúc ${time}` : 'Đã tiếp nhận'}</small>
                    </div>
                    <p>Tin đã được ghi nhận trong tài khoản của bạn.</p>
                  </div>
                </li>
                <li data-state={published || approved ? 'done' : 'active'}>
                  <span>{published || approved ? <Check size={13} /> : <i />}</span>
                  <div>
                    <div className={styles.timelineHeading}>
                      <strong>DWELL kiểm tra nội dung và ảnh</strong>
                      <small>
                        {published || approved
                          ? 'Đã hoàn tất'
                          : pending
                            ? 'Chờ duyệt'
                            : processing
                              ? 'Đang xử lý'
                              : 'Cần kiểm tra'}
                      </small>
                    </div>
                    <p>
                      {processing
                        ? 'Ảnh và video được xử lý trong nền. Nội dung hợp lệ sẽ chuyển vào hàng chờ kiểm duyệt.'
                        : 'Kiểm tra theo quy định nội dung. Bước này không xác minh tình trạng thực tế của căn nhà.'}
                    </p>
                  </div>
                </li>
                <li data-state={published ? 'done' : approved ? 'active' : 'waiting'}>
                  <span>{published ? <Check size={13} /> : <i />}</span>
                  <div>
                    <div className={styles.timelineHeading}>
                      <strong>Tin hiển thị công khai</strong>
                      <small>
                        {published
                          ? 'Đã hiển thị'
                          : approved
                            ? 'Sẵn sàng công khai'
                            : 'Chưa bắt đầu'}
                      </small>
                    </div>
                    <p>
                      Sau khi được duyệt, tin sẽ xuất hiện trong kết quả tìm kiếm với phần chi phí
                      và điều kiện bạn đã nhập.
                    </p>
                  </div>
                </li>
              </ol>
            </section>
            <section className={styles.card}>
              <div className={styles.cardHeading}>
                <h2>Tin đã gửi</h2>
                <Link href={`/landlord/listings?status=${listingsStatus}`}>
                  Xem chi tiết <ArrowUpRight size={12} />
                </Link>
              </div>
              <div className={styles.listing}>
                {photo && (
                  <div className={styles.thumbnail}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo.src} alt="Ảnh bìa tin đã gửi" />
                  </div>
                )}
                <div>
                  <h3>{d.title || 'Tin chưa có tiêu đề'}</h3>
                  <p>
                    {[d.ward, d.province, d.area ? `${d.area} m²` : '', `${photoCount} ảnh`]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <div className={styles.price}>
                  <strong>{d.rent ? `${formatAmount(d.rent)} đ` : 'Chưa cung cấp'}</strong>
                  <p>tiền thuê mỗi tháng</p>
                </div>
              </div>
              {unknown.length > 0 && (
                <p className={styles.listingNote}>
                  {unknown.join(', ')} vẫn đang để “Chưa cung cấp”. Người thuê sẽ thấy đúng như vậy
                  và có thể hỏi lại bạn.
                </p>
              )}
            </section>
            <div className={styles.actions}>
              {approved && (
                <button
                  type="button"
                  className={layout.nextButton}
                  disabled={publishing}
                  onClick={() => void publish()}
                >
                  {publishing ? 'Đang công khai…' : 'Công khai tin'}
                  <ArrowRight size={15} />
                </button>
              )}
              <Link
                href={`/landlord/listings?status=${listingsStatus}`}
                className={approved ? layout.saveButton : layout.nextButton}
              >
                Xem tin đăng của tôi <ArrowRight size={15} />
              </Link>
              {canEdit && (
                <Link
                  href={editHref}
                  onNavigate={(event) => {
                    event.preventDefault();
                    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- Editing must fetch the latest server version and media after submission.
                    window.location.assign(editHref);
                  }}
                  className={layout.saveButton}
                >
                  Chỉnh sửa tin
                </Link>
              )}
              <button type="button" onClick={onNew}>
                Đăng tin khác
              </button>
            </div>
          </main>
          <aside className={`${layout.sidebar} ${layout.propertySidebar}`}>
            <div className={styles.sideCards}>
              <section>
                <h2>Trong lúc chờ duyệt</h2>
                {unknown.length > 0 ? (
                  <div className={styles.suggestion}>
                    <CircleAlert size={15} />
                    <div>
                      <strong>Bổ sung thông tin các khoản phí</strong>
                      <p>Nếu đã biết khoản này, người thuê sẽ tính được đủ hơn.</p>
                      {canEdit && (
                        <Link
                          href={`/landlord/listings/new?edit=${encodeURIComponent(listing.id)}&step=4`}
                          onNavigate={(event) => {
                            event.preventDefault();
                            // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- Editing must fetch the latest server version and media after submission.
                            window.location.assign(
                              `/landlord/listings/new?edit=${encodeURIComponent(listing.id)}&step=4`,
                            );
                          }}
                        >
                          Bổ sung phí
                        </Link>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className={styles.sideText}>Bạn đã khai báo cách tính các khoản phí.</p>
                )}
                <p className={styles.sideText}>
                  {processing
                    ? 'Chờ xử lý ảnh/video hoàn tất để chỉnh sửa. Bạn có thể theo dõi trong Tin đăng của tôi.'
                    : 'Chỉnh sửa nội dung trong lúc chờ duyệt sẽ cần kiểm tra lại.'}
                </p>
              </section>
              <section>
                <h2>Câu hỏi thường gặp</h2>
                {[
                  [
                    'Vì sao tin của tôi chưa hiển thị?',
                    'Tin chỉ công khai sau khi ảnh/video được xử lý và nội dung được duyệt.',
                  ],
                  [
                    'Khi nào tin cần được xác minh?',
                    'Kiểm duyệt nội dung không đồng nghĩa với xác minh thực tế căn nhà.',
                  ],
                  [
                    'Tôi sửa tin trong lúc chờ duyệt được không?',
                    'Bạn có thể sửa khi tin đã xử lý xong ảnh/video. Nội dung chỉnh sửa sẽ được kiểm tra lại.',
                  ],
                ].map(([question, answer]) => (
                  <details key={question}>
                    <summary>{question}</summary>
                    <p>{answer}</p>
                  </details>
                ))}
              </section>
            </div>
          </aside>
        </div>
      </div>
      <footer className={layout.actionBar}>
        <div className={`${layout.actionInner} ${styles.footer}`}>
          <span>
            <Image
              src="/brand/logo-color.png"
              alt="DWELL"
              width={56}
              height={28}
              className="h-6 w-auto"
            />
            An cư bắt đầu từ sự an tâm.
          </span>
          <p>Tin được kiểm duyệt trước khi hiển thị công khai.</p>
        </div>
      </footer>
    </div>
  );
}
