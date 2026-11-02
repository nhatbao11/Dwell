'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Check, Minus, X } from 'lucide-react';
import type { SavedListingItem } from '../../types';
import { formatDate, formatMoney } from '@/lib/format';
import { DialogSurface } from '@/components/ui/DialogSurface';

interface CompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: SavedListingItem[];
}

export function CompareModal({ isOpen, onClose, items }: CompareModalProps) {
  return (
    <DialogSurface open={isOpen} onClose={onClose} labelledBy="compare-modal-title" wide>
      <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-4 py-4 sm:px-6">
          <div>
            <h2 id="compare-modal-title" className="text-lg font-semibold text-[#193158]">
              So sánh {items.length} căn đã chọn
            </h2>
            <p className="text-xs text-[#667085]">
              Đối chiếu chi phí cố định, diện tích và tiện nghi cơ bản.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[#667085] transition-colors hover:bg-surface hover:text-[#193158]"
            aria-label="Đóng so sánh"
          >
            <X size={18} />
          </button>
        </div>

        <p className="px-4 py-3 text-caption text-muted sm:px-6">
          Vuốt ngang để đối chiếu các căn. Chi phí cố định chưa bao gồm tiền cọc; khoản thiếu dữ
          liệu không được tính là 0 đồng.
        </p>
        {/* Comparison Content */}
        <div
          className="min-h-0 overflow-auto px-4 pb-5 sm:px-6"
          role="region"
          aria-label="Bảng so sánh phòng, vuốt ngang để xem các căn"
          tabIndex={0}
        >
          <table className="w-full min-w-[820px] table-fixed border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5E7EB]">
                <th
                  scope="col"
                  className="sticky left-0 z-10 w-32 bg-white py-4 pr-3 font-normal text-muted"
                >
                  Thông tin phòng
                </th>
                {items.map(({ listing }) => (
                  <th scope="col" key={listing.id} className="pb-4 pl-3 pr-4">
                    <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-[#EEF1F5]">
                      <Image
                        src={listing.image?.src || '/images/studio-loft.jpg'}
                        alt={listing.title}
                        fill
                        sizes="(max-width: 640px) 280px, 320px"
                        className="object-cover"
                      />
                    </div>
                    <Link
                      href={`/rooms/${listing.id}`}
                      className="mt-2 line-clamp-2 block font-medium text-[#202938] hover:text-[#193158] hover:underline"
                    >
                      {listing.title}
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] text-sm">
              {/* Giá thuê cơ bản */}
              <tr>
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-white py-3 pr-3 font-medium text-muted"
                >
                  Giá thuê/tháng
                </th>
                {items.map(({ listing }) => (
                  <td key={listing.id} className="py-3 pl-3 pr-4 font-semibold text-[#193158]">
                    {formatMoney(listing.basePriceMonthly)}
                  </td>
                ))}
              </tr>

              {/* Tiền đặt cọc */}
              <tr>
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-white py-3 pr-3 font-medium text-muted"
                >
                  Tiền đặt cọc
                </th>
                {items.map(({ listing }) => (
                  <td key={listing.id} className="py-3 pl-3 pr-4 text-[#202938]">
                    {listing.depositAmount == null
                      ? 'Chưa cung cấp'
                      : formatMoney(listing.depositAmount)}
                  </td>
                ))}
              </tr>

              {/* Chi phí cố định đã biết */}
              <tr>
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-white py-3 pr-3 font-medium text-muted"
                >
                  Chi phí cố định đã biết
                </th>
                {items.map((item) => (
                  <td key={item.id} className="py-3 pl-3 pr-4 font-semibold text-[#254E8C]">
                    {formatMoney(item.fixedCostMonthly)}
                    <p className="mt-1 text-caption font-normal text-muted">{item.costNote}</p>
                  </td>
                ))}
              </tr>

              {/* Diện tích */}
              <tr>
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-white py-3 pr-3 font-medium text-muted"
                >
                  Diện tích
                </th>
                {items.map(({ listing }) => (
                  <td key={listing.id} className="py-3 pl-3 pr-4 text-[#202938]">
                    {listing.areaSqm} m²
                  </td>
                ))}
              </tr>

              {/* Loại hình */}
              <tr>
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-white py-3 pr-3 font-medium text-muted"
                >
                  Loại phòng
                </th>
                {items.map(({ listing }) => (
                  <td key={listing.id} className="py-3 pl-3 pr-4 text-[#202938]">
                    {listing.typeLabel}
                  </td>
                ))}
              </tr>

              {/* Số người ở tối đa */}
              <tr>
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-white py-3 pr-3 font-medium text-muted"
                >
                  Sức chứa
                </th>
                {items.map(({ listing }) => (
                  <td key={listing.id} className="py-3 pl-3 pr-4 text-[#202938]">
                    Tối đa {listing.maxTenants} người
                  </td>
                ))}
              </tr>

              {/* Khu vực */}
              <tr>
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-white py-3 pr-3 font-medium text-muted"
                >
                  Khu vực
                </th>
                {items.map(({ listing }) => (
                  <td key={listing.id} className="py-3 pl-3 pr-4 text-[#475467]">
                    {listing.property.ward}, {listing.property.district}
                  </td>
                ))}
              </tr>

              {/* Wifi / Internet */}
              <tr>
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-white py-3 pr-3 font-medium text-muted"
                >
                  Internet
                </th>
                {items.map(({ listing }) => (
                  <td key={listing.id} className="py-3 pl-3 pr-4">
                    {listing.amenities.includes('wifi') ? (
                      <span className="inline-flex items-center gap-1 text-[#027A48]">
                        <Check size={15} /> Có
                      </span>
                    ) : (
                      <Minus size={15} className="text-muted" />
                    )}
                  </td>
                ))}
              </tr>

              {/* Máy lạnh */}
              <tr>
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-white py-3 pr-3 font-medium text-muted"
                >
                  Máy lạnh
                </th>
                {items.map(({ listing }) => (
                  <td key={listing.id} className="py-3 pl-3 pr-4">
                    {listing.amenities.includes('air_conditioner') ? (
                      <span className="inline-flex items-center gap-1 text-[#027A48]">
                        <Check size={15} /> Có
                      </span>
                    ) : (
                      <Minus size={15} className="text-muted" />
                    )}
                  </td>
                ))}
              </tr>

              {/* Máy giặt */}
              <tr>
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-white py-3 pr-3 font-medium text-muted"
                >
                  Máy giặt
                </th>
                {items.map(({ listing }) => (
                  <td key={listing.id} className="py-3 pl-3 pr-4">
                    {listing.amenities.includes('washing_machine') ? (
                      <span className="inline-flex items-center gap-1 text-[#027A48]">
                        <Check size={15} /> Có
                      </span>
                    ) : (
                      <Minus size={15} className="text-muted" />
                    )}
                  </td>
                ))}
              </tr>

              {/* Thang máy */}
              <tr>
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-white py-3 pr-3 font-medium text-muted"
                >
                  Thang máy
                </th>
                {items.map(({ listing }) => (
                  <td key={listing.id} className="py-3 pl-3 pr-4">
                    {listing.amenities.includes('elevator') ? (
                      <span className="inline-flex items-center gap-1 text-[#027A48]">
                        <Check size={15} /> Có
                      </span>
                    ) : (
                      <Minus size={15} className="text-muted" />
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-white py-3 pr-3 font-medium text-muted"
                >
                  Thời điểm vào ở
                </th>
                {items.map(({ listing }) => (
                  <td key={listing.id} className="py-3 pl-3 pr-4">
                    {listing.availableFrom
                      ? `Từ ${formatDate(listing.availableFrom)}`
                      : 'Chưa cung cấp'}
                  </td>
                ))}
              </tr>
              <tr>
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-white py-3 pr-3 font-medium text-muted"
                >
                  Cập nhật gần nhất
                </th>
                {items.map(({ listing }) => (
                  <td key={listing.id} className="py-3 pl-3 pr-4">
                    {formatDate(listing.updatedAt)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-[#E5E7EB] bg-[#F7F8FA] px-6 py-3">
          <button type="button" onClick={onClose} className="button-outline">
            Đóng
          </button>
        </div>
      </div>
    </DialogSurface>
  );
}
