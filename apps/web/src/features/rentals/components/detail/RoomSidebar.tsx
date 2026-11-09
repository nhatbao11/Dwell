import { ArrowDown, CircleDashed, LockKeyhole, UserRound } from '@/components/ui/icons';
import type { RentalListingDetail } from '@dwell/types';
import { formatMoney } from '@/lib/format';
import { fixedMonthlyCost } from '@/features/rentals/utils/costs';
import { SaveListingButton } from '@/features/rentals/components/SaveListingButton';
import { ContactLandlord } from '@/features/rentals/components/detail/ContactLandlord';
import { ShareListingButton } from '@/features/rentals/components/detail/ShareListingButton';

export function RoomSidebar({ room }: { room: RentalListingDetail }) {
  const questions = [
    ...room.fees
      .filter((fee) => fee.kind === 'UNKNOWN')
      .map((fee) => `${fee.name} được tính như thế nào?`),
    ...(room.foreignTenantsAllowed === null ? ['Khách nước ngoài có được thuê không?'] : []),
    ...(!room.availableFrom ? ['Ngày nào có thể vào ở?'] : []),
    ...(!room.depositReturnPolicy ? ['Điều kiện hoàn cọc được quy định ra sao?'] : []),
  ];
  return (
    <aside aria-label="Giá thuê và người đăng" className="min-w-0">
      <div className="space-y-4 lg:sticky lg:top-[80px]">
        <div className="rounded-xl border border-border p-5">
          <p className="text-label text-muted">Tiền thuê mỗi tháng</p>
          <p className="mt-2 text-[28px] leading-snug font-semibold tabular-nums text-navy">
            {formatMoney(room.basePriceMonthly)}
          </p>
          <p className="mt-1 text-caption text-muted">Chưa gồm phí định kỳ và tiền cọc</p>
          <dl className="mt-5 space-y-3 border-t border-border pt-4 text-label">
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-muted">Chi phí cố định đã biết</dt>
              <dd className="min-w-0 break-words text-right font-semibold text-navy">
                {formatMoney(fixedMonthlyCost(room))}
              </dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-muted">Lưu ý</dt>
              <dd className="max-w-[200px] break-words text-right text-ink">{room.costNote}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-muted">Tiền cọc</dt>
              <dd className="font-medium text-ink">{formatMoney(room.depositAmount)}</dd>
            </div>
          </dl>
          {room.fixedCostBasis && (
            <p className="mt-2 text-caption text-muted">{room.fixedCostBasis}</p>
          )}
          <a
            href="#chi-phi"
            className="text-link mt-2 text-label font-medium text-navy underline decoration-border underline-offset-4"
          >
            Xem chi tiết các khoản phí <ArrowDown size={14} />
          </a>
          <div className="mt-3">
            <ContactLandlord room={room} />
          </div>
          <p className="mt-2 text-caption text-muted">
            Chức năng nhắn tin trực tiếp đang được hoàn thiện.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <SaveListingButton id={room.id} title={room.title} listing={room} variant="outline" />
            <ShareListingButton id={room.id} title={room.title} />
          </div>
        </div>
        <section id="nguoi-dang" className="rounded-xl border border-border p-5">
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface text-navy">
              <UserRound size={21} />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-medium text-ink">
                  {room.advertiser?.displayName ?? 'Người đăng tin'}
                </h2>
                <span className="rounded-md bg-info-soft px-2 py-0.5 text-caption text-info">
                  {room.advertiser?.roleLabel ?? 'Chưa cung cấp tư cách'}
                </span>
              </div>
              <p className="mt-1 text-label text-muted">Tư cách khai báo riêng cho tin đăng này</p>
            </div>
          </div>
          <dl className="mt-4 space-y-2.5 border-t border-border pt-4 text-label">
            {[
              ['Số liên hệ', room.advertiser?.maskedPhone ?? 'Chưa cung cấp'],
              [
                'Tin đang hiển thị',
                room.advertiser?.activeListingsCount !== null &&
                room.advertiser?.activeListingsCount !== undefined
                  ? `${room.advertiser.activeListingsCount} tin`
                  : 'Chưa cung cấp',
              ],
              [
                'Tham gia DWELL',
                room.advertiser?.memberSince?.replace(/^(\d{4})-(\d{2})$/, '$2/$1') ??
                  'Chưa cung cấp',
              ],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-wrap items-baseline justify-between gap-2">
                <dt className="text-muted">{label}</dt>
                <dd className="font-medium text-ink">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 flex items-start gap-1.5 text-caption text-muted">
            <LockKeyhole size={14} className="mt-1 shrink-0" />
            Số liên hệ được che một phần. Thông tin liên hệ do người đăng cung cấp.
          </p>
        </section>
        {questions.length > 0 && (
          <section className="rounded-xl border border-border p-5">
            <h2 className="text-body font-semibold text-ink">
              Còn {questions.length} điều nên hỏi trước
            </h2>
            <ul className="mt-3 space-y-2.5">
              {questions.map((question) => (
                <li key={question} className="flex items-start gap-2 text-label text-muted">
                  <CircleDashed size={15} className="mt-1 shrink-0" />
                  {question}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-caption text-muted">
              Gợi ý dựa trên phần thông tin người đăng còn để trống.
            </p>
          </section>
        )}
      </div>
    </aside>
  );
}

export function MobileRoomContact({ room }: { room: RentalListingDetail }) {
  return (
    <div
      className="mobile-room-contact border-t border-border bg-white/95 backdrop-blur-md lg:hidden"
      aria-label="Tiền thuê và liên hệ chủ nhà"
    >
      <div className="page-container grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
        <div className="min-w-0">
          <p className="text-[19px] leading-snug font-semibold tabular-nums text-navy sm:text-[22px]">
            {formatMoney(room.basePriceMonthly)}
          </p>
          <a href="#chi-phi" className="text-caption text-muted underline underline-offset-2">
            Tiền thuê/tháng · Xem phí
          </a>
        </div>
        <ContactLandlord room={room} compact />
      </div>
    </div>
  );
}
