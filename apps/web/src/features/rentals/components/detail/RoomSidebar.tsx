import { ArrowDown, CircleDashed, LockKeyhole, UserRound } from '@/components/ui/icons';
import type { RentalListingDetail } from '@dwell/types';
import { formatMoney, formatRentalCost } from '@/lib/format';
import { fixedMonthlyCost } from '@/features/rentals/utils/costs';
import { SaveListingButton } from '@/features/rentals/components/SaveListingButton';
import { ContactLandlord } from '@/features/rentals/components/detail/ContactLandlord';
import { ShareListingButton } from '@/features/rentals/components/detail/ShareListingButton';

export function RoomSidebar({ room }: { room: RentalListingDetail }) {
  const isCommercial =
    room.typeLabel === 'Mặt bằng' || room.property?.propertyType === 'COMMERCIAL_SPACE';
  const unitPricePerSqm =
    room.areaSqm > 0 ? Math.round(room.basePriceMonthly / room.areaSqm) : null;

  const questions = isCommercial
    ? [
        ...room.fees
          .filter((fee) => fee.kind === 'UNKNOWN')
          .map((fee) => `${fee.name} được tính như thế nào?`),
        ...(!room.availableFrom ? ['Mặt bằng có thể bàn giao từ ngày nào?'] : []),
        'Có hỗ trợ thời gian thi công / setup mặt bằng không?',
        'Có thể xuất hóa đơn VAT hoặc hợp đồng doanh nghiệp không?',
        ...(!room.depositReturnPolicy ? ['Điều kiện hoàn cọc và thanh lý hợp đồng ra sao?'] : []),
      ]
    : [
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
        <div className="hidden rounded-xl border border-border p-5 lg:block">
          <p className="text-label text-muted">
            {isCommercial ? 'Tiền thuê mặt bằng' : 'Tiền thuê mỗi tháng'}
          </p>
          <p className="mt-2 text-[28px] leading-snug font-semibold tabular-nums text-navy">
            {formatMoney(room.basePriceMonthly)}
          </p>
          {isCommercial && unitPricePerSqm ? (
            <p className="mt-0.5 text-label font-medium text-navy">
              ~{formatMoney(unitPricePerSqm)}/m²/tháng · {room.areaSqm} m²
            </p>
          ) : null}
          <p className="mt-1 text-caption text-muted">
            {isCommercial ? 'Chưa gồm phí dịch vụ và tiền cọc' : 'Chưa gồm phí định kỳ và tiền cọc'}
          </p>
          <dl className="mt-5 space-y-3 border-t border-border pt-4 text-label">
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-muted">Chi phí cố định đã biết</dt>
              <dd className="min-w-0 break-words text-right font-semibold text-navy">
                {formatMoney(fixedMonthlyCost(room))}
              </dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-muted">Lưu ý</dt>
              <dd className="max-w-[65%] break-words text-right text-ink lg:max-w-[210px]">
                {room.costNote}
              </dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-muted">{isCommercial ? 'Tiền cọc mặt bằng' : 'Tiền cọc'}</dt>
              <dd className="font-medium text-ink">{formatRentalCost(room.depositAmount)}</dd>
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
            <ContactLandlord
              room={room}
              label={isCommercial ? 'Liên hệ thuê mặt bằng' : undefined}
            />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <SaveListingButton id={room.id} title={room.title} listing={room} variant="outline" />
            <ShareListingButton id={room.id} title={room.title} />
          </div>
        </div>
        <section id="nguoi-dang" className="rounded-xl border border-border p-3.5 sm:p-5">
          <div className="flex items-start gap-2.5 sm:gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface text-navy sm:size-11">
              <UserRound size={18} className="sm:size-[21px]" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <h2 className="text-[14px] font-medium text-ink sm:text-base">
                  {room.advertiser?.displayName ?? 'Người đăng tin'}
                </h2>
                <span className="rounded-md bg-info-soft px-2 py-0.5 text-caption text-info">
                  {room.advertiser?.roleLabel ?? 'Chưa cung cấp tư cách'}
                </span>
              </div>
              <p className="mt-0.5 text-label text-muted sm:mt-1">
                Tư cách khai báo riêng cho tin đăng này
              </p>
            </div>
          </div>
          <dl className="mt-3 space-y-2 border-t border-border pt-3 text-label sm:mt-4 sm:space-y-2.5 sm:pt-4">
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
          <p className="mt-3 flex items-start gap-1.5 text-caption text-muted sm:mt-4">
            <LockKeyhole size={14} className="mt-0.5 shrink-0 sm:mt-1" />
            Số liên hệ được che một phần. Thông tin liên hệ do người đăng cung cấp.
          </p>
        </section>
        {questions.length > 0 && (
          <section className="rounded-xl border border-border p-3.5 sm:p-5">
            <h2 className="text-[14px] font-semibold text-ink sm:text-body">
              Còn {questions.length} điều nên hỏi trước
            </h2>
            <ul className="mt-2.5 space-y-2 sm:mt-3 sm:space-y-2.5">
              {questions.map((question) => (
                <li key={question} className="flex items-start gap-2 text-label text-muted">
                  <CircleDashed size={14} className="mt-0.5 shrink-0 sm:mt-1 sm:size-[15px]" />
                  {question}
                </li>
              ))}
            </ul>
            <p className="mt-2.5 text-caption text-muted sm:mt-3">
              Gợi ý dựa trên phần thông tin người đăng còn để trống.
            </p>
          </section>
        )}
      </div>
    </aside>
  );
}

export function MobileRoomContact({ room }: { room: RentalListingDetail }) {
  const isCommercial =
    room.typeLabel === 'Mặt bằng' || room.property?.propertyType === 'COMMERCIAL_SPACE';
  const unitPricePerSqm =
    room.areaSqm > 0 ? Math.round(room.basePriceMonthly / room.areaSqm) : null;

  return (
    <div
      className="mobile-room-contact border-t border-border bg-white/95 shadow-[0_-6px_24px_rgb(14_33_64/0.08)] backdrop-blur-md lg:hidden"
      aria-label={
        isCommercial ? 'Giá thuê và liên hệ chủ mặt bằng' : 'Tiền thuê và liên hệ chủ nhà'
      }
    >
      <div className="page-container grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1.5 py-2 sm:gap-3 sm:py-3">
        <div className="min-w-0">
          <p className="truncate text-[15.5px] leading-snug font-semibold tabular-nums text-navy sm:text-[20px]">
            {formatMoney(room.basePriceMonthly)}
            <span className="ml-1 text-[11px] font-normal text-muted sm:text-caption">/tháng</span>
          </p>
          {isCommercial && unitPricePerSqm ? (
            <p className="truncate text-[10.5px] font-medium text-navy sm:text-caption">
              ~{formatMoney(unitPricePerSqm)}/m² · {room.areaSqm} m²
            </p>
          ) : (
            <a
              href="#chi-phi"
              className="inline-block truncate text-[10.5px] text-muted underline underline-offset-2 sm:text-caption"
            >
              Chi phí cố định đã biết: {formatMoney(fixedMonthlyCost(room))}
            </a>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <SaveListingButton id={room.id} title={room.title} listing={room} variant="bar" />
          <ContactLandlord room={room} compact label={isCommercial ? 'Liên hệ thuê' : undefined} />
        </div>
      </div>
    </div>
  );
}
