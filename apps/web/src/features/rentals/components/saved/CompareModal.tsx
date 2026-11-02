'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Check, Minus, X } from 'lucide-react';
import type { SavedListingItem } from '../../types';
import { formatMoney } from '@/lib/format';

interface CompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: SavedListingItem[];
}

export function CompareModal({ isOpen, onClose, items }: CompareModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/60 backdrop-blur-xs"
    >
      <div className="relative flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-6 py-4">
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
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#667085] transition-colors hover:bg-surface hover:text-[#193158]"
            aria-label="Đóng so sánh"
          >
            <X size={18} />
          </button>
        </div>

        {/* Comparison Content */}
        <div className="overflow-x-auto p-6">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5E7EB]">
                <th className="w-1/4 pb-4 font-normal text-[#667085]">Thông tin phòng</th>
                {items.map(({ listing }) => (
                  <th key={listing.id} className="w-1/4 pb-4 pr-4">
                    <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-[#EEF1F5]">
                      <Image
                        src={listing.image?.src || '/images/studio-loft.jpg'}
                        alt={listing.title}
                        fill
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
            <tbody className="divide-y divide-[#E5E7EB] text-[13.5px]">
              {/* Giá thuê cơ bản */}
              <tr>
                <td className="py-3 font-medium text-[#667085]">Giá thuê/tháng</td>
                {items.map(({ listing }) => (
                  <td key={listing.id} className="py-3 pr-4 font-semibold text-[#193158]">
                    {formatMoney(listing.basePriceMonthly)}
                  </td>
                ))}
              </tr>

              {/* Tiền đặt cọc */}
              <tr>
                <td className="py-3 font-medium text-[#667085]">Tiền đặt cọc</td>
                {items.map(({ listing }) => (
                  <td key={listing.id} className="py-3 pr-4 text-[#202938]">
                    {formatMoney(listing.depositAmount)}
                  </td>
                ))}
              </tr>

              {/* Chi phí cố định đã biết */}
              <tr>
                <td className="py-3 font-medium text-[#667085]">Tổng cố định ước tính</td>
                {items.map((item) => (
                  <td key={item.id} className="py-3 pr-4 font-semibold text-[#254E8C]">
                    {formatMoney(item.fixedCostMonthly)}
                  </td>
                ))}
              </tr>

              {/* Diện tích */}
              <tr>
                <td className="py-3 font-medium text-[#667085]">Diện tích</td>
                {items.map(({ listing }) => (
                  <td key={listing.id} className="py-3 pr-4 text-[#202938]">
                    {listing.areaSqm} m²
                  </td>
                ))}
              </tr>

              {/* Loại hình */}
              <tr>
                <td className="py-3 font-medium text-[#667085]">Loại phòng</td>
                {items.map(({ listing }) => (
                  <td key={listing.id} className="py-3 pr-4 text-[#202938]">
                    {listing.typeLabel}
                  </td>
                ))}
              </tr>

              {/* Số người ở tối đa */}
              <tr>
                <td className="py-3 font-medium text-[#667085]">Sức chứa</td>
                {items.map(({ listing }) => (
                  <td key={listing.id} className="py-3 pr-4 text-[#202938]">
                    Tối đa {listing.maxTenants} người
                  </td>
                ))}
              </tr>

              {/* Khu vực */}
              <tr>
                <td className="py-3 font-medium text-[#667085]">Khu vực</td>
                {items.map(({ listing }) => (
                  <td key={listing.id} className="py-3 pr-4 text-[#475467]">
                    {listing.property.ward}, {listing.property.district}
                  </td>
                ))}
              </tr>

              {/* Wifi / Internet */}
              <tr>
                <td className="py-3 font-medium text-[#667085]">Internet</td>
                {items.map(({ listing }) => (
                  <td key={listing.id} className="py-3 pr-4">
                    {listing.amenities.includes('wifi') ? (
                      <span className="inline-flex items-center gap-1 text-[#027A48]">
                        <Check size={15} /> Có
                      </span>
                    ) : (
                      <Minus size={15} className="text-[#98A2B3]" />
                    )}
                  </td>
                ))}
              </tr>

              {/* Máy lạnh */}
              <tr>
                <td className="py-3 font-medium text-[#667085]">Máy lạnh</td>
                {items.map(({ listing }) => (
                  <td key={listing.id} className="py-3 pr-4">
                    {listing.amenities.includes('air_conditioner') ? (
                      <span className="inline-flex items-center gap-1 text-[#027A48]">
                        <Check size={15} /> Có
                      </span>
                    ) : (
                      <Minus size={15} className="text-[#98A2B3]" />
                    )}
                  </td>
                ))}
              </tr>

              {/* Máy giặt */}
              <tr>
                <td className="py-3 font-medium text-[#667085]">Máy giặt</td>
                {items.map(({ listing }) => (
                  <td key={listing.id} className="py-3 pr-4">
                    {listing.amenities.includes('washing_machine') ? (
                      <span className="inline-flex items-center gap-1 text-[#027A48]">
                        <Check size={15} /> Có
                      </span>
                    ) : (
                      <Minus size={15} className="text-[#98A2B3]" />
                    )}
                  </td>
                ))}
              </tr>

              {/* Thang máy */}
              <tr>
                <td className="py-3 font-medium text-[#667085]">Thang máy</td>
                {items.map(({ listing }) => (
                  <td key={listing.id} className="py-3 pr-4">
                    {listing.amenities.includes('elevator') ? (
                      <span className="inline-flex items-center gap-1 text-[#027A48]">
                        <Check size={15} /> Có
                      </span>
                    ) : (
                      <Minus size={15} className="text-[#98A2B3]" />
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-[#E5E7EB] bg-[#F7F8FA] px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#D4DAE3] bg-white px-4 py-2 text-sm font-medium text-[#193158] hover:border-[#193158]"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
