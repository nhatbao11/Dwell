'use client';
import Link from 'next/link';
import { X, ArrowUpRight, Info } from '@/components/ui/icons';
import { DialogSurface } from '@/components/ui/DialogSurface';
import { roomDetailsHref } from '@/lib/routes';
import type { SavedListingItem } from '../../types';
export function ContactModal({
  item,
  onClose,
}: {
  item: SavedListingItem | null;
  onClose: () => void;
}) {
  return (
    <DialogSurface open={Boolean(item)} onClose={onClose} labelledBy="contact-modal-title">
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="contact-modal-title" className="text-lg font-semibold text-navy">
              Liên hệ người đăng
            </h2>
            <p className="mt-2 text-sm text-muted">{item?.listing.title}</p>
          </div>
          <button
            type="button"
            aria-label="Đóng liên hệ"
            onClick={onClose}
            className="icon-button shrink-0"
          >
            <X size={20} />
          </button>
        </div>
        <p className="mt-5 flex gap-2 rounded-xl bg-surface p-4 text-sm text-muted">
          <Info size={18} className="mt-1 shrink-0" />
          Xem thông tin người đăng và điều kiện thuê tại trang chi tiết trước khi liên hệ. Thông tin
          trong bản dựng là dữ liệu mẫu.
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <button type="button" onClick={onClose} className="button-outline">
            Đóng
          </button>
          {item && (
            <Link href={roomDetailsHref(item.listing.id)} className="button-primary">
              Xem thông tin liên hệ
              <ArrowUpRight size={16} />
            </Link>
          )}
        </div>
      </div>
    </DialogSurface>
  );
}
