'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { Copy, Play } from '@/components/ui/icons';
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
const images = [
  '/images/rooms/studio-loft-bedroom.jpg',
  '/images/rooms/studio-dining.jpg',
  '/images/rooms/studio-kitchen.jpg',
  '/images/student-room.jpg',
  '/images/rooms/studio-bathroom.jpg',
  '/images/metro-studio.jpg',
];
export function AdminListingReviewView({ listingId }: { listingId: string }) {
  const { listings, users, moderate, audit } = useAdmin();
  const { reviews, saveReview } = useOperations();
  const { notify } = useToast();
  const listing = listings.find((l) => l.id === listingId);
  const draft = reviews[listingId] ?? {
    groups: Array.from({ length: 6 }, () => 'unchecked' as const),
    note: '',
  };
  const [decision, setDecision] = useState<ModerationState | null>(null),
    [reason, setReason] = useState(''),
    [error, setError] = useState(''),
    [media, setMedia] = useState<string | null>(null);
  if (!listing)
    return (
      <EmptyState
        title="Không tìm thấy tin đăng"
        description="Quay lại hàng đợi để chọn tin đăng mẫu khác."
      />
    );
  const owner = users.find((u) => u.id === listing.ownerId);
  const editable = ['pending', 'changes_requested'].includes(listing.status);
  const passed = draft.groups.filter((s) => s === 'pass').length;
  const changes = draft.groups.filter((s) => s === 'changes').length;
  const unchecked = 6 - passed - changes;
  const shortVideo = listingId === 'LST-000927';
  const duration = shortVideo ? 29 : 30;
  const gallery = [listing.image.src, ...images.filter((src) => src !== listing.image.src)].slice(
    0,
    6,
  );
  function update(value: Partial<ListingReviewDraft>) {
    saveReview(listingId, { ...draft, ...value });
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!decision) return;
    if (reason.trim().length < 10) {
      setError('Nhập lý do có ít nhất 10 ký tự.');
      return;
    }
    if (decision === 'approved' && (passed !== 6 || shortVideo)) {
      setError('Cần đạt đủ 6 nhóm và video tối thiểu 30 giây.');
      return;
    }
    if (decision === 'changes_requested' && !changes) {
      setError('Đánh dấu ít nhất một nhóm cần sửa.');
      return;
    }
    moderate(
      listingId,
      decision,
      `${reason.trim()}\nChecklist: ${REVIEW_GROUPS.map((g, i) => `${g}: ${{ unchecked: 'Chưa kiểm tra', pass: 'Đạt', changes: 'Cần sửa' }[draft.groups[i]]}`).join('; ')}${draft.note.trim() ? `\nGhi chú nội bộ: ${draft.note.trim()}` : ''}`,
    );
    setDecision(null);
    notify({ message: 'Đã ghi nhận quyết định kiểm duyệt trong bản mẫu.' });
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
        <div className="flex items-start gap-4 p-5">
          <Image
            src={listing.image.src}
            alt={listing.image.alt}
            width={86}
            height={64}
            className="h-16 w-20 rounded-lg object-cover"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold">{listing.title}</h1>
              <ListingBadge value={listing.status} />
            </div>
            <button
              className="admin-link text-sm text-muted"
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
              <Copy size={15} />
            </button>
          </div>
        </div>
        <div className="mx-5 grid grid-cols-2 gap-4 border-t border-border py-5 text-sm xl:grid-cols-4">
          {[
            ['Ngày gửi', adminDate(listing.submittedAt, true)],
            ['Chủ nhà', owner?.fullName ?? ''],
            ['Lần gửi duyệt hiện tại', `Lần ${listing.submissionCount}`],
            ['Lượt đăng còn lại', '1 lượt (dữ liệu minh họa)'],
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
            footer="Thông tin vị trí do người đăng cung cấp. Số nhà chi tiết được trao đổi khi người thuê liên hệ."
          >
            <DetailRows
              rows={[
                ['Loại hình nhà', listing.typeLabel],
                ['Địa chỉ', listing.area],
                ['Khu vực', listing.area],
                ['Ghi chú vị trí', 'Chưa cung cấp'],
              ]}
            />
          </Panel>
          <Panel
            title="Thông tin căn nhà"
            description="Dữ liệu minh họa hồ sơ gửi duyệt."
            footer="Thông tin do người đăng cung cấp."
          >
            <p className="px-5 pt-4 text-sm leading-6">{listing.description}</p>
            <DetailRows
              rows={[
                ['Tiêu đề', listing.title],
                ['Diện tích', `${listing.areaSqm} m²`],
                ['Số phòng ngủ', '1 phòng ngủ'],
                ['Số phòng vệ sinh', '1 phòng vệ sinh'],
                ['Khu bếp', 'Khu bếp riêng'],
                ['Nội thất', 'Nội thất cơ bản'],
              ]}
            />
            <div className="flex flex-wrap gap-2 p-5">
              {['Máy lạnh', 'Internet', 'Gửi xe', 'Máy nước nóng'].map((a) => (
                <Badge key={a}>{a}</Badge>
              ))}
            </div>
          </Panel>
          <Panel
            title="Hình ảnh và video"
            footer="Ảnh trong bản dựng được dùng để minh họa bố cục; chưa đối chiếu với căn nhà thật."
          >
            <div className="space-y-3 p-5">
              <div className="flex flex-wrap gap-2 text-xs">
                <Badge tone="info">6 ảnh</Badge>
                <Badge tone={shortVideo ? 'warning' : 'info'}>Video 00:{duration}</Badge>
                <span className="text-muted">Tối thiểu 5 ảnh và video tổng quan 30 giây.</span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {gallery.map((src, i) => (
                  <button
                    type="button"
                    key={`${src}-${i}`}
                    className="relative aspect-[4/3] overflow-hidden rounded-lg"
                    aria-label={`Xem ảnh ${i + 1}`}
                    onClick={() => setMedia(src)}
                  >
                    <Image
                      src={src}
                      alt={`Ảnh minh họa căn nhà ${i + 1}`}
                      fill
                      sizes="(max-width:768px) 40vw, 18vw"
                      className="object-cover"
                    />
                    {i === 0 && (
                      <span className="absolute top-2 left-2 rounded bg-navy/90 px-2 py-1 text-[10px] text-white">
                        Ảnh đại diện
                      </span>
                    )}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3 rounded-lg border border-border p-3">
                <div className="relative flex h-16 w-24 items-center justify-center overflow-hidden rounded bg-slate-100">
                  <Play size={22} />
                </div>
                <div>
                  <p className="text-sm font-medium">Video tổng quan · 00:{duration}</p>
                  <p className="mt-1 text-xs text-muted">
                    Hồ sơ minh họa thời lượng, chưa đính kèm tệp phát video.
                  </p>
                </div>
              </div>
              {shortVideo && (
                <Alert tone="warning">
                  Video 29 giây chưa đủ yêu cầu 30 giây. Cần yêu cầu chủ nhà bổ sung trước khi phê
                  duyệt.
                </Alert>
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
                ['Tiền cọc · 1 tháng', adminMoney(listing.basePriceMonthly)],
                ['Phí quản lý /tháng', '200.000 đ'],
                ['Điện · theo sử dụng', '3.800 đ/kWh'],
                ['Nước /người/tháng', '100.000 đ'],
                ['Gửi xe /xe/tháng', '100.000 đ'],
                ['Phí dịch vụ /tháng', '100.000 đ'],
                ['Phí khác', 'Chưa cung cấp'],
              ]}
            />
            <div className="m-5 rounded-lg bg-slate-50 p-3">
              <div className="flex flex-wrap justify-between gap-2 text-sm">
                <span>
                  Chi phí cố định đã biết{' '}
                  <span className="block text-xs text-muted">
                    Minh họa cho 1 người, 1 xe; chưa gồm điện, cọc.
                  </span>
                </span>
                <strong>{adminMoney(listing.basePriceMonthly + 500000)}/tháng</strong>
              </div>
            </div>
          </Panel>
          <Panel
            title="Điều kiện thuê"
            footer="Điều kiện thuê do chủ nhà khai báo, chưa xác nhận với người thuê."
          >
            <DetailRows
              rows={[
                ['Thời hạn thuê', 'Tối thiểu 6 tháng'],
                ['Nhận phòng từ', '05/11/2026'],
                ['Số người ở', 'Tối đa 2 người'],
                ['Quy định', 'Không nuôi thú cưng · Không hút thuốc trong nhà · Giờ giấc tự do'],
                ['Thông tin bổ sung', 'Chưa cung cấp'],
              ]}
            />
          </Panel>
          <Panel
            title="Liên hệ"
            footer="Thông tin liên hệ hiển thị dạng rút gọn trong khu vực quản trị."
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
                ['Số điện thoại', owner?.phone],
                ['Email', owner?.email],
              ]}
            />
          </Panel>
          <Panel
            title="Lịch sử kiểm duyệt"
            footer="Các sự kiện đã ghi không sửa hoặc xóa trong bản mẫu."
          >
            <div className="p-5">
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
                  mẫu
                </p>
              </div>
            </div>
          </Panel>
        </div>
        <aside className="admin-panel p-5 xl:sticky xl:top-5">
          <h2 className="font-semibold">Checklist kiểm duyệt</h2>
          <p className="mt-1 text-sm text-muted">Đánh dấu từng nhóm trước khi ra quyết định.</p>
          <div className="my-4 text-xs text-muted">
            <p className="mb-2 flex justify-between gap-2">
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
              <div key={g} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <p className="text-[13px]">{g}</p>
                <div role="group" aria-label={g} className="flex gap-1">
                  {(['unchecked', 'pass', 'changes'] as const).map((s, j) => (
                    <button
                      type="button"
                      key={s}
                      disabled={i === 2 && shortVideo && s === 'pass'}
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
              disabled={!editable || passed !== 6 || shortVideo}
              onClick={() => start('approved')}
            >
              Phê duyệt & xuất bản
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
          onClose={() => setDecision(null)}
        >
          <form className="space-y-4" onSubmit={submit}>
            <Alert>Quyết định và checklist được ghi vào lịch sử dữ liệu mẫu.</Alert>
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
            <button className="admin-button admin-button-primary" type="submit">
              Xác nhận quyết định
            </button>
          </form>
        </AdminDialog>
      )}
      {media && (
        <AdminDialog open wide title="Ảnh minh họa căn nhà" onClose={() => setMedia(null)}>
          <div className="relative aspect-[4/3]">
            <Image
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
