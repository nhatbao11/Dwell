'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { ApiResponse, RentalListing, RentalListingDetail } from '@dwell/types';
import { Alert } from '@/components/ui/Alert';
import { MapPin, ArrowUpRight, Navigation, X } from '@/components/ui/icons';
import { formatMoney } from '@/lib/format';
import { fullPublicLocationLabel } from '@/lib/location-label';
import { ContactLandlord } from '../detail/ContactLandlord';
import { RentalImage } from '../RentalImage';

export function MapListingDetails({
  listing,
  onClose,
  distanceKm,
}: {
  listing: RentalListing;
  onClose?: () => void;
  distanceKm?: number;
}) {
  const [detail, setDetail] = useState<RentalListingDetail | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError('');
      try {
        const response = await fetch(`/api/rentals/${encodeURIComponent(listing.id)}`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        const body: ApiResponse<RentalListingDetail> = await response.json();
        if (!response.ok || !body.success || !body.data)
          throw new Error(
            response.status === 404
              ? 'Tin này không còn công khai hoặc phòng không còn trống.'
              : 'Chưa tải được địa chỉ và thông tin mới nhất. Hãy thử lại.',
          );
        if (!controller.signal.aborted) setDetail(body.data);
      } catch (cause) {
        if (!controller.signal.aborted) {
          setDetail(null);
          setError(cause instanceof Error ? cause.message : 'Chưa tải được thông tin tin đăng.');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [listing.id, retry]);
  const room = detail || listing;
  const address = detail ? fullPublicLocationLabel(detail.property) : '';
  return (
    <article
      aria-label={`Thông tin ${listing.title}`}
      aria-busy={loading}
      className="overflow-hidden rounded-xl border border-border bg-white shadow-sm"
    >
      <div className="flex items-start gap-3 p-3">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-surface">
          <RentalImage
            key={room.image.src}
            src={room.image.src}
            alt={room.image.alt}
            fill
            sizes="80px"
            className="object-cover"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs text-muted">
              {room.typeLabel} · {room.areaSqm} m²
            </p>
            {onClose && (
              <button
                type="button"
                aria-label="Đóng thông tin phòng"
                onClick={onClose}
                className="-mt-1 -mr-1 flex size-6 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface"
              >
                <X size={16} />
              </button>
            )}
          </div>
          <h3 className="mt-1 text-sm leading-5 font-semibold text-wrap break-words text-navy">
            {room.title}
          </h3>
          <p className="mt-2 text-base font-semibold text-navy">
            {formatMoney(room.basePriceMonthly)}
            <span className="text-xs font-normal text-muted"> /tháng</span>
          </p>
          {distanceKm !== undefined && (
            <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted">
              <Navigation size={12} />
              {distanceKm.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} km
            </p>
          )}
        </div>
      </div>
      <div className="space-y-3 px-3 pb-3">
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="flex items-center gap-1.5 text-xs font-medium text-navy">
            <MapPin size={15} aria-hidden="true" />
            Địa chỉ đầy đủ
          </p>
          {loading ? (
            <p role="status" className="mt-1.5 text-sm text-muted">
              Đang tải địa chỉ…
            </p>
          ) : error ? (
            <Alert tone="warning" className="mt-2">
              <p>{error}</p>
              <button
                type="button"
                onClick={() => setRetry((value) => value + 1)}
                className="block min-h-10 underline"
              >
                Tải lại thông tin
              </button>
            </Alert>
          ) : (
            <p className="mt-1.5 text-sm leading-6 break-words text-ink">
              {address || 'Người đăng chưa cung cấp địa chỉ.'}
            </p>
          )}
          {!loading && detail && !detail.property.addressLine && (
            <p className="mt-1 text-xs text-muted">Người đăng chưa cung cấp số nhà, tên đường.</p>
          )}
        </div>
        <div className="grid grid-cols-2 items-start gap-2">
          <ContactLandlord room={room} label="Liên hệ" />
          <Link
            href={`/rooms/${encodeURIComponent(listing.id)}`}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border px-2 py-2.5 text-[13.5px] font-semibold text-navy transition hover:bg-slate-50 sm:min-h-12 sm:py-3 sm:text-body"
          >
            Xem chi tiết
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
