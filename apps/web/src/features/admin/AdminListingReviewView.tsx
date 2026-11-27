'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { Copy } from '@/components/ui/icons';
import { formatRentalCost } from '@/lib/format';
import { Alert } from '@/components/ui/Alert';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/providers/ToastProvider';
import { useAdmin } from './components/AdminProvider';
import { useOperations } from './components/OperationsProvider';
import { AdminDialog, Badge, DetailRows, ListingBadge, Panel } from './components/AdminUI';
import { EventList } from './components/OperationsUI';
import { adminDate, adminMoney, MODERATION_LABELS } from './config';
import { REVIEW_GROUPS } from './operations-config';
import type { ModerationState } from './types';
import type { ListingReviewDraft } from './operations-types';
export function AdminListingReviewView({ listingId }: { listingId: string }) {
  const { listings, users, moderate, audit, listingReviews, moderationError, moderationLoading } =
    useAdmin();
  const { reviews, saveReview } = useOperations();
  const { notify } = useToast();
  const listing = listings.find((l) => l.id === listingId);
  const real = listingReviews[listingId];
  const commercial = real?.draft.type === 'Mặt bằng';
  const reviewKey = `${listingId}:${real?.revision || 0}`;
  const draft = reviews[reviewKey] ?? {
    groups: Array.from({ length: 6 }, (_, i) => {
      const check = real?.checks[i];
      return check === 'pass' || check === 'changes' ? check : 'unchecked';
    }),
    note: '',
  };
  const [decision, setDecision] = useState<ModerationState | null>(null),
    [reason, setReason] = useState(''),
    [error, setError] = useState(''),
    [submitting, setSubmitting] = useState(false),
    [media, setMedia] = useState<string | null>(null);
  if (!listing)
    return (
      <EmptyState
        title={moderationLoading ? 'Đang tải tin đăng…' : 'Không tải được tin đăng'}
        description={moderationError || 'Quay lại hàng đợi để chọn tin đăng khác.'}
      />
    );
  const owner = users.find((u) => u.id === listing.ownerId);
  const editable = listing.status === 'pending';
  const passed = draft.groups.filter((s) => s === 'pass').length;
  const changes = draft.groups.filter((s) => s === 'changes').length;
  const unchecked = 6 - passed - changes;
  const video = real?.assets.find((a) => a.kind === 'VIDEO');
  const seconds = Math.floor(video?.seconds || 0);
  const duration = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  const gallery = real
    ? real.media
        .filter((m) => m.slot !== 'video')
        .flatMap((m) => {
          const a = real.assets.find((a) => a.id === m.assetId);
          return a?.url ? [{ url: a.url, cover: m.slot === `photo-${real.cover}` }] : [];
        })
    : [];
  function update(value: Partial<ListingReviewDraft>) {
    saveReview(reviewKey, { ...draft, ...value });
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!decision || submitting) return;
    if (reason.trim().length < 10) {
      setError('Nhập lý do có ít nhất 10 ký tự.');
      return;
    }
    if (decision === 'approved' && passed !== 6) {
      setError('Cần đạt đủ 6 nhóm kiểm duyệt.');
      return;
    }
    if (decision === 'changes_requested' && !changes) {
      setError('Đánh dấu ít nhất một nhóm cần sửa.');
      return;
    }
    setSubmitting(true);
    try {
      await moderate(listingId, decision, reason.trim(), draft.groups);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không ghi nhận được quyết định.');
      return;
    } finally {
      setSubmitting(false);
    }
    setDecision(null);
    notify({
      message: decision === 'approved' ? 'Đã duyệt và công khai tin.' : 'Đã lưu kết quả duyệt.',
    });
  }
  const start = (state: ModerationState) => {
    setReason('');
    setError('');
    setDecision(state);
  };
  return (
    <div className="space-y-4">
      <div className="mb-5 flex flex-wrap justify-between gap-3 text-sm">
        <p className="text-muted">
          Kiểm duyệt tin / <span className="text-navy">{listing.id}</span>
        </p>
        <Link href="/admin/moderation" className="admin-link">
          ← Quay lại danh sách
        </Link>
      </div>
      <Panel>
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:gap-4 sm:p-5">
          <Image
            unoptimized
            src={listing.image.src}
            alt={listing.image.alt}
            width={86}
            height={64}
            className="h-20 w-28 shrink-0 rounded-lg object-cover sm:h-16 sm:w-20"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold sm:text-xl">{listing.title}</h1>
              <ListingBadge value={listing.status} />
            </div>
            <button
              className="admin-link break-all text-left text-xs text-muted sm:text-sm"
              aria-label="Sao chép mã tin"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(listing.id);
                  notify({ message: 'Đã sao chép mã tin.' });
                } catch {
                  notify({ message: 'Không thể sao chép mã tin.', tone: 'error' });
                }
              }}
            >
              {listing.id}
              <Copy size={15} className="shrink-0" />
            </button>
          </div>
        </div>
        <div className="mx-4 grid grid-cols-2 gap-4 border-t border-border py-4 text-sm sm:mx-5 sm:py-5 xl:grid-cols-4">
          {[
            ['Ngày gửi', adminDate(listing.submittedAt, true)],
            ['Chủ nhà', owner?.fullName ?? ''],
            ['Lần gửi duyệt hiện tại', `Lần ${listing.submissionCount}`],
            ['Công khai', 'Tự động ngay khi phê duyệt'],
          ].map(([k, v]) => (
            <div key={k}>
              <p className="mb-1 text-xs text-muted">{k}</p>
              {v}
            </div>
          ))}
        </div>
      </Panel>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-4">
          <Panel
            title="Loại hình và vị trí"
            footer="Đối chiếu địa chỉ và tọa độ do chủ nhà cung cấp trước khi phê duyệt."
          >
            <DetailRows
              rows={[
                ['Loại hình nhà', listing.typeLabel],
                ['Địa chỉ chi tiết', real?.draft.address || 'Chưa cung cấp'],
                ['Khu vực', listing.area],
                [
                  'Tọa độ',
                  real?.draft.latitude != null && real?.draft.longitude != null
                    ? `${real.draft.latitude}, ${real.draft.longitude}`
                    : 'Chưa cung cấp',
                ],
              ]}
            />
          </Panel>
          <Panel
            title={commercial ? 'Thông tin mặt bằng' : 'Thông tin căn nhà'}
            description="Thông tin trong phiên bản đã gửi duyệt."
            footer="Thông tin do người đăng cung cấp."
          >
            <p className="px-5 pt-4 text-sm leading-6">{listing.description}</p>
            <DetailRows
              rows={
                commercial
                  ? [
                      ['Tiêu đề', listing.title],
                      ['Diện tích', `${listing.areaSqm} m²`],
                    ]
                  : [
                      ['Tiêu đề', listing.title],
                      ['Diện tích', `${listing.areaSqm} m²`],
                      ['Số phòng ngủ', real?.draft.bedrooms || 'Chưa cung cấp'],
                      [
                        'Gác lửng',
                        real?.draft.loft === 'Có'
                          ? `Có · ${real.draft.loftArea || '—'} m²`
                          : real?.draft.loft || 'Chưa cung cấp',
                      ],
                      ['Số phòng vệ sinh', real?.draft.bathroom || 'Chưa cung cấp'],
                      ['Khu bếp', real?.draft.kitchen || 'Chưa cung cấp'],
                      ['Nội thất', real?.draft.furnishing || 'Chưa cung cấp'],
                      ['Ban công', real?.draft.balcony || 'Chưa cung cấp'],
                      ['Cửa sổ', real?.draft.window || 'Chưa cung cấp'],
                      ['Lối đi', real?.draft.entrance || 'Chưa cung cấp'],
                    ]
              }
            />
            <div className="flex flex-wrap gap-2 p-5">
              {[...(real?.draft.equipment || []), ...(real?.draft.amenities || [])].map((a) => (
                <Badge key={a}>{a}</Badge>
              ))}
            </div>
          </Panel>
          <Panel title="Hình ảnh và video" footer="Ảnh và video do chủ nhà cung cấp.">
            <div className="space-y-3 p-5">
              <div className="flex flex-wrap gap-2 text-xs">
                <Badge tone="info">{gallery.length} ảnh</Badge>
                <Badge tone="info">{video ? `Video ${duration}` : 'Không có video'}</Badge>
                <span className="text-muted">
                  {commercial
                    ? 'Tối thiểu 3 ảnh thực tế; video không bắt buộc.'
                    : 'Tối thiểu 5 ảnh thực tế; video không bắt buộc.'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {gallery.map(({ url: src, cover }, i) => (
                  <button
                    type="button"
                    key={`${src}-${i}`}
                    className="relative aspect-[4/3] overflow-hidden rounded-lg"
                    aria-label={`Xem ảnh ${i + 1}`}
                    onClick={() => setMedia(src)}
                  >
                    <Image
                      unoptimized
                      src={src}
                      alt={`Ảnh minh họa căn nhà ${i + 1}`}
                      fill
                      sizes="(max-width:768px) 40vw, 18vw"
                      className="object-cover"
                    />
                    {cover && (
                      <span className="absolute top-2 left-2 rounded bg-navy/90 px-2 py-1 text-[10px] text-white">
                        Ảnh đại diện
                      </span>
                    )}
                  </button>
                ))}
              </div>
              {video && (
                <section aria-label="Video tổng quan" className="space-y-2">
                  <h3 className="text-sm font-medium">Video tổng quan · {duration}</h3>
                  {video.url ? (
                    <video
                      src={video.url}
                      controls
                      playsInline
                      preload="metadata"
                      aria-label="Video tổng quan căn nhà"
                      className="aspect-video max-h-[70vh] w-full rounded-lg bg-black object-contain"
                    />
                  ) : (
                    <Alert tone="warning">
                      Video chưa sẵn sàng để xem. Tải lại trang trước khi đánh giá nhóm hình ảnh và
                      video.
                    </Alert>
                  )}
                </section>
              )}
            </div>
          </Panel>
          <Panel
            title="Giá thuê và chi phí"
            description="Đơn vị của từng khoản được ghi ngay dưới tên phí."
            footer="Không cộng tiền cọc, điện theo sử dụng hay các khoản phí chưa rõ cách tính vào tổng cố định."
          >
            <DetailRows
              rows={[
                ['Tiền thuê /tháng', adminMoney(listing.basePriceMonthly)],
                [
                  'Tiền cọc',
                  real?.draft.deposit
                    ? formatRentalCost(Number(real.draft.deposit))
                    : 'Chưa cung cấp',
                ],
                ...(real?.draft.fees || []).map((f): [string, string] => [
                  f.name + ' · ' + f.unit,
                  f.mode === 'UNKNOWN' || f.mode === 'NEGOTIATED'
                    ? f.mode === 'NEGOTIATED'
                      ? 'Thỏa thuận'
                      : 'Chưa cung cấp'
                    : f.amount === ''
                      ? 'Chưa nhập số tiền'
                      : formatRentalCost(
                          Number(f.amount),
                          ` / ${f.unit.replace(/^đ\//, '')} · ${f.mode === 'USAGE' ? 'Theo sử dụng' : 'Cố định'}`,
                        ),
                ]),
              ]}
            />
            <div className="m-5 rounded-lg bg-slate-50 p-3">
              <div className="flex flex-wrap justify-between gap-2 text-sm">
                <span>
                  Chi phí cố định đã biết{' '}
                  <span className="block text-xs text-muted">
                    Theo các khoản phí cố định đã khai báo; chưa gồm điện và cọc.
                  </span>
                </span>
                <strong>
                  {adminMoney(
                    listing.basePriceMonthly === null
                      ? null
                      : listing.basePriceMonthly +
                          (real?.draft.fees || [])
                            .filter((f) => f.mode === 'FIXED')
                            .reduce((sum, f) => sum + Number(f.amount), 0),
                  )}
                  /tháng
                </strong>
              </div>
            </div>
          </Panel>
          <Panel
            title="Điều kiện thuê"
            footer="Điều kiện thuê do chủ nhà khai báo, chưa xác nhận với người thuê."
          >
            <DetailRows
              rows={
                commercial
                  ? [
                      [
                        'Thời hạn thuê',
                        real?.draft.minLease
                          ? `Tối thiểu ${real.draft.minLease} tháng`
                          : 'Thỏa thuận',
                      ],
                      [
                        'Bàn giao',
                        real?.draft.availability === 'now'
                          ? 'Có thể bàn giao ngay'
                          : real?.draft.availability === 'date'
                            ? real.draft.availableDate || 'Chưa chọn ngày'
                            : 'Thỏa thuận',
                      ],
                      ['Chính sách cọc', real?.draft.depositPolicy || 'Chưa cung cấp'],
                      ['Điều kiện sử dụng', real?.draft.otherRules || 'Chưa cung cấp'],
                    ]
                  : [
                      ['Thời hạn thuê', `Tối thiểu ${real?.draft.minLease || '—'} tháng`],
                      [
                        'Nhận phòng từ',
                        real?.draft.availability === 'now'
                          ? 'Có thể nhận ngay'
                          : real?.draft.availability === 'date'
                            ? real.draft.availableDate || 'Chưa chọn ngày'
                            : 'Linh hoạt',
                      ],
                      ['Số người ở', `Tối đa ${real?.draft.maxTenants || '—'} người`],
                      [
                        'Quy định',
                        [real?.draft.pets, real?.draft.smoking, real?.draft.curfew]
                          .filter(Boolean)
                          .join(' · '),
                      ],
                      [
                        'Thời hạn hợp đồng',
                        real?.draft.contractMonths
                          ? `${real.draft.contractMonths} tháng`
                          : 'Chưa cung cấp',
                      ],
                      ['Gia hạn', real?.draft.renewal || 'Chưa cung cấp'],
                      [
                        'Báo trước khi trả phòng',
                        real?.draft.noticeDays
                          ? /^\d+$/.test(real.draft.noticeDays)
                            ? `${real.draft.noticeDays} ngày`
                            : real.draft.noticeDays
                          : 'Chưa cung cấp',
                      ],
                      [
                        'Giờ đóng / mở cửa',
                        real?.draft.curfew === 'Có quy định giờ giấc'
                          ? `${real.draft.closeTime} – ${real.draft.openTime}`
                          : 'Không giới hạn',
                      ],
                      ['Ghi chú giờ giấc', real?.draft.curfewNote || 'Chưa cung cấp'],
                      [
                        'Thú cưng',
                        [real?.draft.pets, real?.draft.petsNote].filter(Boolean).join(' · ') ||
                          'Chưa cung cấp',
                      ],
                      ['Nấu ăn', real?.draft.cooking || 'Chưa cung cấp'],
                      [
                        'Tiếng ồn',
                        [
                          real?.draft.noise,
                          real?.draft.noise === 'Có khung giờ hạn chế' &&
                          real?.draft.quietStart &&
                          real?.draft.quietEnd
                            ? `${real.draft.quietStart} – ${real.draft.quietEnd}`
                            : '',
                        ]
                          .filter(Boolean)
                          .join(' · ') || 'Chưa cung cấp',
                      ],
                      ['Chính sách cọc', real?.draft.depositPolicy || 'Chưa cung cấp'],
                      ['Quy định khác', real?.draft.otherRules || 'Chưa cung cấp'],
                    ]
              }
            />
          </Panel>
          <Panel
            title="Liên hệ"
            footer="Thông tin liên hệ do chủ nhà khai báo trong phiên bản gửi duyệt."
          >
            <DetailRows
              rows={[
                [
                  'Chủ nhà',
                  <Link key="owner" href={`/admin/users/${listing.ownerId}`} className="underline">
                    {owner?.fullName}
                  </Link>,
                ],
                ['User ID', listing.ownerId],
                ['Người liên hệ', real?.draft.contactName || owner?.fullName],
                ['Số điện thoại liên hệ', real?.draft.phone || owner?.phone],
                ['Email liên hệ', real?.draft.email || 'Chưa cung cấp'],
                ['Email tài khoản', owner?.email],
              ]}
            />
          </Panel>
          <Panel title="Lịch sử kiểm duyệt" footer="Lịch sử xử lý của phiên bản tin đăng.">
            <div className="p-5">
              {real?.reason && (
                <div className="mb-4 rounded-lg border border-border p-3 text-sm">
                  <p className="font-medium">{MODERATION_LABELS[listing.status]}</p>
                  <p className="mt-1 whitespace-pre-wrap text-muted">{real.reason}</p>
                </div>
              )}
              <EventList
                events={audit
                  .filter((a) => a.listingId === listingId)
                  .map((a) => ({
                    id: a.id,
                    recordId: listingId,
                    at: a.createdAt,
                    author: a.author,
                    kind: 'status',
                    body: `${a.action}\n${a.detail}`,
                  }))}
              />
              <div className="border-t border-border pt-4 text-sm">
                <strong>Chủ nhà gửi tin · Lần {listing.submissionCount}</strong>
                <p className="mt-1 text-xs text-muted">
                  {adminDate(listing.submittedAt, true)} · Hệ thống · Trạng thái ban đầu của hồ sơ
                </p>
              </div>
            </div>
          </Panel>
        </div>
        <aside className="admin-panel p-4 sm:p-5 xl:sticky xl:top-[88px]">
          <h2 className="font-semibold">Checklist kiểm duyệt</h2>
          <p className="mt-1 text-sm text-muted">Đánh dấu từng nhóm trước khi ra quyết định.</p>
          <div className="my-4 text-xs text-muted">
            <p className="mb-2 flex flex-wrap justify-between gap-2">
              <span>{passed}/6 nhóm đạt</span>
              <span>
                {unchecked} chưa kiểm tra · {changes} cần chỉnh sửa
              </span>
            </p>
            <progress
              className="admin-progress"
              max={6}
              value={passed}
              aria-label="Tiến độ kiểm duyệt"
            />
          </div>
          <fieldset disabled={!editable} className="min-w-0 divide-y divide-border">
            {REVIEW_GROUPS.map((g, i) => (
              <div
                key={g}
                className="flex flex-col items-start gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="text-[13px] font-medium sm:font-normal">{g}</p>
                <div
                  role="group"
                  aria-label={g}
                  className="grid w-full grid-cols-3 gap-1.5 sm:flex sm:w-auto sm:gap-1"
                >
                  {(['unchecked', 'pass', 'changes'] as const).map((s, j) => (
                    <button
                      type="button"
                      key={s}
                      aria-pressed={draft.groups[i] === s}
                      className="admin-check-button"
                      onClick={() =>
                        update({ groups: draft.groups.map((v, k) => (k === i ? s : v)) })
                      }
                    >
                      {['Chưa', 'Đạt', 'Cần sửa'][j]}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </fieldset>
          <label className="mt-3 block text-sm">
            Ghi chú nội bộ
            <textarea
              className="admin-input mt-2"
              rows={3}
              maxLength={1500}
              disabled={!editable}
              value={draft.note}
              onChange={(e) => update({ note: e.target.value })}
              placeholder="Ghi lại nội dung trao đổi với chủ nhà..."
            />
          </label>
          <p className="my-3 text-xs text-muted">Ghi chú chỉ hiển thị trong khu vực quản trị.</p>
          <div className="space-y-2 border-t border-border pt-4">
            <button
              className="admin-button admin-button-primary w-full"
              disabled={!editable || passed !== 6}
              onClick={() => start('approved')}
            >
              Phê duyệt và công khai
            </button>
            <button
              className="admin-button w-full"
              disabled={!editable || changes === 0}
              onClick={() => start('changes_requested')}
            >
              Yêu cầu chỉnh sửa
            </button>
            <button
              className="admin-button w-full !border-error-border !text-error"
              disabled={!editable}
              onClick={() => start('rejected')}
            >
              Từ chối
            </button>
          </div>
          <p className="mt-3 text-xs leading-5 text-muted">
            {editable
              ? `Còn ${unchecked} nhóm chưa kiểm tra. Phê duyệt khi đủ 6 nhóm đạt và hồ sơ hợp lệ.`
              : `Tin đang ở trạng thái ${MODERATION_LABELS[listing.status].toLowerCase()}.`}
          </p>
        </aside>
      </div>
      {decision && (
        <AdminDialog
          open
          title={`${MODERATION_LABELS[decision]} · ${listing.id}`}
          onClose={() => {
            if (!submitting) setDecision(null);
          }}
        >
          <form className="space-y-4" onSubmit={submit}>
            <Alert>
              {decision === 'approved'
                ? 'Tin sẽ được công khai ngay khi xác nhận phê duyệt. Kỳ đăng mới sử dụng một lượt đăng; cập nhật trong kỳ hiện tại giữ nguyên thời hạn.'
                : 'Xác nhận quyết định kiểm duyệt và nhận xét dành cho chủ trọ.'}
            </Alert>
            <label className="block text-sm">
              Nhận xét / lý do *
              <textarea
                className="admin-input mt-2"
                rows={4}
                maxLength={1500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            {error && <Alert tone="error">{error}</Alert>}
            <button
              className="admin-button admin-button-primary"
              type="submit"
              disabled={submitting}
            >
              {submitting ? 'Đang xử lý…' : 'Xác nhận quyết định'}
            </button>
          </form>
        </AdminDialog>
      )}
      {media && (
        <AdminDialog
          open
          wide
          title={commercial ? 'Ảnh mặt bằng' : 'Ảnh minh họa căn nhà'}
          onClose={() => setMedia(null)}
        >
          <div className="relative aspect-[4/3]">
            <Image
              unoptimized
              src={media}
              alt="Ảnh minh họa phóng lớn"
              fill
              sizes="80vw"
              className="object-contain"
            />
          </div>
        </AdminDialog>
      )}
    </div>
  );
}
