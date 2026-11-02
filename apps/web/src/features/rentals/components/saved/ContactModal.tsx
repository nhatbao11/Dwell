'use client';

import { Phone, Mail, MessageSquare, X } from 'lucide-react';
import type { SavedListingItem } from '../../types';

interface ContactModalProps {
  item: SavedListingItem | null;
  onClose: () => void;
}

export function ContactModal({ item, onClose }: ContactModalProps) {
  if (!item) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/60 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <h3 id="contact-modal-title" className="text-lg font-semibold text-[#193158]">
              Liên hệ chủ nhà
            </h3>
            <p className="mt-1 line-clamp-1 text-xs text-[#667085]">{item.listing.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#667085] hover:bg-surface hover:text-[#193158]"
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          <div className="flex items-center gap-3 rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EEF3FA] text-[#254E8C]">
              <Phone size={18} />
            </div>
            <div>
              <p className="text-xs text-[#667085]">Số điện thoại chủ nhà</p>
              <p className="font-semibold text-[#193158]">0908 123 456 (Zalo)</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFFAEB] text-[#B54708]">
              <Mail size={18} />
            </div>
            <div>
              <p className="text-xs text-[#667085]">Email liên hệ</p>
              <p className="font-semibold text-[#193158]">chunha.dwell@example.com</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#ECFDF3] text-[#027A48]">
              <MessageSquare size={18} />
            </div>
            <div>
              <p className="text-xs text-[#667085]">Hẹn xem phòng trực tiếp</p>
              <p className="text-xs text-[#475467]">
                Thời gian thuận tiện: 17:00 - 20:00 hằng ngày
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#D4DAE3] px-4 py-2 text-sm font-medium text-[#193158] hover:border-[#193158]"
          >
            Đóng
          </button>
          <a
            href="tel:0908123456"
            className="rounded-lg bg-[#193158] px-4 py-2 text-sm font-semibold text-white hover:bg-[#254E8C]"
          >
            Gọi ngay
          </a>
        </div>
      </div>
    </div>
  );
}
