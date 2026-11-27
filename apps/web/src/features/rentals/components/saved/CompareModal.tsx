'use client';
import { formatListingPrice } from '@/lib/format';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Check, Minus, X } from '@/components/ui/icons';
import type { SavedListingItem } from '../../types';
import { formatDate, formatMoney, formatRentalCost } from '@/lib/format';
import { DialogSurface } from '@/components/ui/DialogSurface';
import { hasAmenity } from '../../config/amenities';
import { fullPublicLocationLabel } from '@/lib/location-label';

interface CompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: SavedListingItem[];
}

export function CompareModal({ isOpen, onClose, items }: CompareModalProps) {
  const [cachedItems, setCachedItems] = useState<SavedListingItem[]>(items);
  if (items.length >= 2 && items !== cachedItems) {
    setCachedItems(items);
  }
  const activeItems = items.length >= 2 ? items : cachedItems;

  const stickyRowHeaderClass =
    'sticky left-0 z-10 w-[104px] border-r border-border/80 bg-white py-2.5 pl-4 pr-2.5 text-xs font-medium text-muted shadow-[2px_0_6px_-2px_rgb(14_33_64/0.06)] sm:w-36 sm:py-3 sm:pl-0 sm:pr-3 sm:text-sm';

  const cellClass = 'py-2.5 px-3 text-xs sm:py-3 sm:pl-3 sm:pr-4 sm:text-sm';

  return (
    <DialogSurface open={isOpen} onClose={onClose} labelledBy="compare-modal-title" wide>
      <div className="flex max-h-[calc(88dvh-1rem)] flex-col overflow-hidden sm:max-h-[calc(100dvh-2.5rem)]">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3 sm:px-6 sm:py-4">
          <div className="min-w-0 pr-2">
            <h2 id="compare-modal-title" className="text-base font-semibold text-navy sm:text-lg">
              So sánh {activeItems.length} căn đã chọn
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Đối chiếu chi phí cố định, diện tích và tiện nghi cơ bản.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-navy sm:h-11 sm:w-11"
            aria-label="Đóng so sánh"
          >
            <X size={18} />
          </button>
        </div>

        <p className="shrink-0 border-b border-border/60 bg-surface/50 px-4 py-2 text-[11.5px] text-muted sm:border-b-0 sm:bg-transparent sm:px-6 sm:py-2.5 sm:text-xs">
          {activeItems.length >= 3
            ? 'Vuốt ngang để xem đủ 3 căn. Chi phí hiển thị chưa bao gồm tiền đặt cọc.'
            : 'Chi phí cố định hiển thị bên dưới chưa bao gồm tiền đặt cọc.'}
        </p>

        {/* Comparison Table Content */}
        <div
          className="min-h-0 flex-1 overflow-auto overscroll-contain px-0 pb-2 sm:px-6 sm:pb-5"
          role="region"
          aria-label="Bảng so sánh phòng, vuốt ngang để xem các căn"
          tabIndex={0}
        >
          <table
            className={`w-full table-fixed border-collapse text-left text-xs sm:text-sm ${
              activeItems.length <= 2
                ? 'min-w-full sm:min-w-[680px]'
                : 'min-w-[496px] sm:min-w-[840px]'
            }`}
          >
            <thead className="sticky top-0 z-20 bg-white shadow-[0_1px_0_0_var(--color-border)]">
              <tr className="border-b border-border">
                <th
                  scope="col"
                  className="sticky left-0 z-30 w-[104px] border-r border-border/80 bg-white py-3 pl-4 pr-2.5 text-xs font-medium text-muted shadow-[2px_0_6px_-2px_rgb(14_33_64/0.06)] sm:w-36 sm:py-4 sm:pl-0 sm:pr-3 sm:text-sm sm:font-normal"
                >
                  Thông tin phòng
                </th>
                {activeItems.map(({ listing }) => (
                  <th
                    scope="col"
                    key={listing.id}
                    className="bg-white py-2.5 px-3 align-top sm:pb-4 sm:pt-3 sm:pl-3 sm:pr-4"
                  >
                    <div className="relative h-[74px] w-full overflow-hidden rounded-lg bg-[#EEF1F5] sm:h-auto sm:aspect-video">
                      <Image
                        unoptimized
                        src={listing.image?.src || '/images/studio-loft.jpg'}
                        alt={listing.title}
                        fill
                        sizes="(max-width: 640px) 160px, 320px"
                        className="object-cover"
                      />
                    </div>
                    <Link
                      href={`/rooms/${listing.id}`}
                      onClick={onClose}
                      className="mt-1.5 line-clamp-2 block text-xs leading-[16px] font-medium text-ink hover:text-navy hover:underline sm:mt-2 sm:text-sm sm:leading-snug"
                    >
                      {listing.title}
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {/* Giá thuê cơ bản */}
              <tr>
                <th scope="row" className={stickyRowHeaderClass}>
                  Giá thuê/tháng
                </th>
                {activeItems.map(({ listing }) => (
                  <td
                    key={listing.id}
                    className={`${cellClass} font-semibold text-navy tabular-nums`}
                  >
                    {formatListingPrice(listing)}
                  </td>
                ))}
              </tr>

              {/* Tiền đặt cọc */}
              <tr>
                <th scope="row" className={stickyRowHeaderClass}>
                  Tiền đặt cọc
                </th>
                {activeItems.map(({ listing }) => (
                  <td key={listing.id} className={`${cellClass} text-ink tabular-nums`}>
                    {listing.depositAmount == null
                      ? 'Chưa cung cấp'
                      : formatRentalCost(listing.depositAmount)}
                  </td>
                ))}
              </tr>

              {/* Chi phí cố định đã biết */}
              <tr>
                <th scope="row" className={stickyRowHeaderClass}>
                  Chi phí cố định đã biết
                </th>
                {activeItems.map((item) => (
                  <td key={item.id} className={`${cellClass} font-semibold text-info tabular-nums`}>
                    {formatMoney(item.fixedCostMonthly)}
                    <p className="mt-0.5 text-[11px] leading-[15px] font-normal text-muted sm:mt-1 sm:text-caption">
                      {item.costNote}
                    </p>
                  </td>
                ))}
              </tr>

              {/* Diện tích */}
              <tr>
                <th scope="row" className={stickyRowHeaderClass}>
                  Diện tích
                </th>
                {activeItems.map(({ listing }) => (
                  <td key={listing.id} className={`${cellClass} text-ink tabular-nums`}>
                    {listing.areaSqm} m²
                  </td>
                ))}
              </tr>

              {/* Loại hình */}
              <tr>
                <th scope="row" className={stickyRowHeaderClass}>
                  Loại phòng
                </th>
                {activeItems.map(({ listing }) => (
                  <td key={listing.id} className={`${cellClass} text-ink`}>
                    {listing.typeLabel}
                  </td>
                ))}
              </tr>

              {/* Số người ở tối đa */}
              <tr>
                <th scope="row" className={stickyRowHeaderClass}>
                  Sức chứa
                </th>
                {activeItems.map(({ listing }) => (
                  <td key={listing.id} className={`${cellClass} text-ink`}>
                    {listing.maxTenants == null
                      ? 'Mặt bằng kinh doanh'
                      : `Tối đa ${listing.maxTenants} người`}
                  </td>
                ))}
              </tr>

              {/* Khu vực */}
              <tr>
                <th scope="row" className={stickyRowHeaderClass}>
                  Khu vực
                </th>
                {activeItems.map(({ listing }) => (
                  <td key={listing.id} className={`${cellClass} text-[#475467]`}>
                    {fullPublicLocationLabel(listing.property)}
                  </td>
                ))}
              </tr>

              {/* Wifi / Internet */}
              <tr>
                <th scope="row" className={stickyRowHeaderClass}>
                  Internet
                </th>
                {activeItems.map(({ listing }) => (
                  <td key={listing.id} className={cellClass}>
                    {hasAmenity(listing.amenities, 'wifi') ? (
                      <span className="inline-flex items-center gap-1 text-success">
                        <Check size={14} /> Có
                      </span>
                    ) : (
                      <Minus size={14} className="text-muted" />
                    )}
                  </td>
                ))}
              </tr>

              {/* Máy lạnh */}
              <tr>
                <th scope="row" className={stickyRowHeaderClass}>
                  Máy lạnh
                </th>
                {activeItems.map(({ listing }) => (
                  <td key={listing.id} className={cellClass}>
                    {hasAmenity(listing.amenities, 'air_conditioner') ? (
                      <span className="inline-flex items-center gap-1 text-success">
                        <Check size={14} /> Có
                      </span>
                    ) : (
                      <Minus size={14} className="text-muted" />
                    )}
                  </td>
                ))}
              </tr>

              {/* Máy giặt */}
              <tr>
                <th scope="row" className={stickyRowHeaderClass}>
                  Máy giặt
                </th>
                {activeItems.map(({ listing }) => (
                  <td key={listing.id} className={cellClass}>
                    {hasAmenity(listing.amenities, 'washing_machine') ? (
                      <span className="inline-flex items-center gap-1 text-success">
                        <Check size={14} /> Có
                      </span>
                    ) : (
                      <Minus size={14} className="text-muted" />
                    )}
                  </td>
                ))}
              </tr>

              {/* Thang máy */}
              <tr>
                <th scope="row" className={stickyRowHeaderClass}>
                  Thang máy
                </th>
                {activeItems.map(({ listing }) => (
                  <td key={listing.id} className={cellClass}>
                    {hasAmenity(listing.amenities, 'elevator') ? (
                      <span className="inline-flex items-center gap-1 text-success">
                        <Check size={14} /> Có
                      </span>
                    ) : (
                      <Minus size={14} className="text-muted" />
                    )}
                  </td>
                ))}
              </tr>

              <tr>
                <th scope="row" className={stickyRowHeaderClass}>
                  Thời điểm vào ở
                </th>
                {activeItems.map(({ listing }) => (
                  <td key={listing.id} className={cellClass}>
                    {listing.availableFrom
                      ? `Từ ${formatDate(listing.availableFrom)}`
                      : 'Chưa cung cấp'}
                  </td>
                ))}
              </tr>

              <tr>
                <th scope="row" className={stickyRowHeaderClass}>
                  Cập nhật gần nhất
                </th>
                {activeItems.map(({ listing }) => (
                  <td key={listing.id} className={cellClass}>
                    {formatDate(listing.updatedAt)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 justify-end border-t border-border bg-canvas px-4 py-2.5 sm:px-6 sm:py-3">
          <button type="button" onClick={onClose} className="button-outline w-full sm:w-auto">
            Đóng
          </button>
        </div>
      </div>
    </DialogSurface>
  );
}
