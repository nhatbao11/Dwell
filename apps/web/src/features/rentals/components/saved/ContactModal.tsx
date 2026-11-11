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
        <p className="mt-4 flex gap-2 rounded-xl bg-surface p-3.5 text-sm text-muted">
          <Info size={18} className="mt-0.5 shrink-0" />
          Xem đầy đủ thông tin chủ trọ, điều kiện thuê và đặt lịch hẹn tại trang chi tiết phòng.
        </p>
        <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="button-outline w-full sm:w-auto">
            Đóng
          </button>
          {item && (
            <Link
              href={roomDetailsHref(item.listing.id)}
              className="button-primary w-full justify-center sm:w-auto"
            >
              Xem chi tiết phòng
              <ArrowUpRight size={16} />
            </Link>
          )}
        </div>
      </div>
    </DialogSurface>
  );
}
