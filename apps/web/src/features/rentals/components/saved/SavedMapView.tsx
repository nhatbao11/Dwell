'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import L from 'leaflet';
import type { RentalListing } from '@dwell/types';
import { Alert } from '@/components/ui/Alert';
import { MapPin } from '@/components/ui/icons';
import { SavedMapListingDetails } from './SavedMapListingDetails';
import { loadTenantSaved } from '../../data/tenant-saved.client';
import 'leaflet/dist/leaflet.css';
import styles from './SavedMapView.module.css';

type LocatedListing = RentalListing & { location: { latitude: number; longitude: number } };
function hasLocation(listing: RentalListing): listing is LocatedListing {
  const point = listing.location;
  return Boolean(
    point &&
    Number.isFinite(point.latitude) &&
    Math.abs(point.latitude) <= 90 &&
    Number.isFinite(point.longitude) &&
    Math.abs(point.longitude) <= 180,
  );
}

export default function SavedMapView({
  localListings,
  tenantId,
}: {
  localListings: RentalListing[];
  tenantId?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const infoPanel = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const markers = useRef<L.LayerGroup | null>(null);
  const request = useRef<AbortController | null>(null);
  const [remote, setRemote] = useState({
    listings: [] as RentalListing[],
    total: 0,
    page: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(Boolean(tenantId));
  const [error, setError] = useState('');
  const [tileError, setTileError] = useState(false);
  const [fitVersion, setFitVersion] = useState(0);
  const [selection, setSelection] = useState<{ ids: string[]; activeId: string } | null>(null);
  const listings = tenantId ? remote.listings : localListings;
  const total = tenantId ? remote.total : localListings.length;
  const located = useMemo(() => listings.filter(hasLocation), [listings]);
  const selectedListings = located.filter((listing) => selection?.ids.includes(listing.id));
  const selectedListing = selectedListings.find((listing) => listing.id === selection?.activeId);

  useEffect(() => {
    if (!tenantId) return;
    const controller = new AbortController();
    request.current = controller;
    void loadTenantSaved(1, 50, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted)
          setRemote({ ...result, listings: result.listings.map((item) => item.listing) });
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('Chưa tải được vị trí tin đã lưu. Hãy thử lại.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => {
      controller.abort();
      request.current = null;
    };
  }, [tenantId]);

  async function loadMore() {
    const signal = request.current?.signal;
    if (loading || !signal || signal.aborted) return;
    setLoading(true);
    setError('');
    try {
      const result = await loadTenantSaved(remote.page + 1, 50, signal);
      if (signal.aborted) return;
      setRemote((old) => ({
        ...result,
        listings: [
          ...new Map(
            [...old.listings, ...result.listings.map((item) => item.listing)].map((listing) => [
              listing.id,
              listing,
            ]),
          ).values(),
        ],
      }));
    } catch {
      if (!signal.aborted) setError('Chưa tải được vị trí tin đã lưu. Hãy thử lại.');
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    if (!host.current) return;
    const instance = L.map(host.current, { scrollWheelZoom: false }).setView([16.1, 106.3], 5);
    map.current = instance;
    markers.current = L.layerGroup().addTo(instance);
    const tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(instance);
    let failures = 0;
    let loaded = false;
    tiles.on('tileload', () => {
      loaded = true;
      setTileError(false);
    });
    tiles.on('tileerror', () => {
      if (++failures >= 6 && !loaded) setTileError(true);
    });
    const timeout = window.setTimeout(() => {
      if (!loaded) setTileError(true);
    }, 12000);
    const observer = new ResizeObserver(() => instance.invalidateSize());
    observer.observe(host.current);
    return () => {
      window.clearTimeout(timeout);
      observer.disconnect();
      instance.remove();
      map.current = null;
      markers.current = null;
    };
  }, []);

  useEffect(() => {
    const instance = map.current;
    const layer = markers.current;
    if (!instance || !layer) return;
    const renderMarkers = () => {
      layer.clearLayers();
      const groups = new Map<string, LocatedListing[]>();
      for (const listing of located) {
        const point = instance.project([listing.location.latitude, listing.location.longitude]);
        const key = `${Math.floor(point.x / 100)},${Math.floor(point.y / 48)}`;
        groups.set(key, [...(groups.get(key) || []), listing]);
      }
      for (const group of groups.values()) {
        const first = group[0];
        const label =
          group.length > 1 ? `${group.length} tin trong khu vực này` : `Xem vị trí: ${first.title}`;
        const icon = document.createElement('span');
        icon.className = styles.price;
        icon.textContent =
          group.length > 1
            ? `${group.length} tin`
            : first.basePriceMonthly === null
              ? first.priceLabel || 'Thương lượng'
              : `${Number((first.basePriceMonthly / 1000000).toFixed(2)).toLocaleString('vi-VN')} tr`;
        const bounds = L.latLngBounds(
          group.map((listing) => [listing.location.latitude, listing.location.longitude]),
        );
        const marker = L.marker(bounds.getCenter(), {
          title: label,
          icon: L.divIcon({
            className: styles.pin,
            html: icon,
            iconSize: [94, 34],
            iconAnchor: [47, 40],
          }),
        }).addTo(layer);
        marker.getElement()?.setAttribute('aria-label', label);
        marker.getElement()?.setAttribute('data-listing-count', String(group.length));
        marker.on('click', () => {
          setSelection({ ids: group.map((listing) => listing.id), activeId: first.id });
          if (window.matchMedia('(max-width: 1023px)').matches)
            requestAnimationFrame(() =>
              infoPanel.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }),
            );
        });
      }
    };
    if (located.length)
      instance.fitBounds(
        L.latLngBounds(
          located.map((listing) => [listing.location.latitude, listing.location.longitude]),
        ),
        { padding: [48, 48], maxZoom: 15, animate: false },
      );
    renderMarkers();
    instance.on('zoomend', renderMarkers);
    return () => {
      instance.off('zoomend', renderMarkers);
    };
  }, [located, fitVersion]);

  return (
    <section aria-label="Vị trí tin đã lưu" aria-busy={loading} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p aria-live="polite" className="text-muted">
          {loading && !listings.length
            ? 'Đang tải vị trí tin đã lưu…'
            : `${located.length} tin có vị trí trên bản đồ · ${listings.length}/${total} tin đã tải`}
        </p>
        <button
          type="button"
          className="flex min-h-10 items-center gap-1.5 rounded-lg border border-border px-3 font-medium text-navy disabled:opacity-50"
          disabled={!located.length}
          onClick={() => setFitVersion((value) => value + 1)}
        >
          <MapPin size={16} />
          Xem tất cả vị trí
        </button>
      </div>
      {error && (
        <Alert tone="warning">
          {error}{' '}
          <button
            type="button"
            disabled={loading}
            onClick={loadMore}
            className="min-h-10 underline"
          >
            Thử lại
          </button>
        </Alert>
      )}
      {tileError && (
        <Alert tone="warning">
          Chưa tải được nền bản đồ. Bạn vẫn có thể chọn các điểm đã lưu hoặc đóng bản đồ để xem danh
          sách.
        </Alert>
      )}
      {!loading && !listings.length && !error && (
        <p className="rounded-lg bg-slate-50 p-4 text-sm text-muted">
          Bạn chưa có tin đã lưu.{' '}
          <Link href="/search" className="font-medium text-navy underline">
            Tìm nhà để lưu tin
          </Link>
        </p>
      )}
      {listings.length > located.length && (
        <p className="text-sm text-muted">
          {listings.length - located.length} tin chưa có tọa độ nên chưa thể đánh dấu. Bạn vẫn xem
          được các tin này trong Danh sách.
        </p>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div
          ref={host}
          role="region"
          aria-label="Bản đồ các tin đã lưu"
          className="relative isolate z-0 h-[38dvh] scroll-mt-24 min-h-[260px] w-full overflow-hidden rounded-xl border border-border sm:h-[50dvh] lg:h-[64dvh] lg:min-h-[480px]"
        />
        <div ref={infoPanel} className="min-w-0 scroll-mt-24 space-y-3">
          {selectedListing && (
            <button
              type="button"
              className="flex min-h-10 items-center gap-1.5 text-sm font-medium text-navy lg:hidden"
              onClick={() => host.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })}
            >
              <MapPin size={16} aria-hidden="true" />
              Quay lại bản đồ
            </button>
          )}
          {selectedListings.length > 1 && (
            <div className="rounded-xl border border-border bg-slate-50 p-3">
              <label htmlFor="saved-map-selection" className="text-sm font-medium text-navy">
                {selectedListings.length} tin trong khu vực đã chọn
              </label>
              <select
                id="saved-map-selection"
                aria-label="Chọn tin trong khu vực"
                value={selection?.activeId}
                onChange={(event) =>
                  setSelection((old) => (old ? { ...old, activeId: event.target.value } : old))
                }
                className="mt-2 h-11 w-full min-w-0 rounded-lg border border-border bg-white px-2 text-sm text-ink"
              >
                {selectedListings.map((listing) => (
                  <option key={listing.id} value={listing.id}>
                    {listing.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="mt-2 min-h-10 text-sm font-medium text-navy underline"
                onClick={() =>
                  map.current?.fitBounds(
                    L.latLngBounds(
                      selectedListings.map((listing) => [
                        listing.location.latitude,
                        listing.location.longitude,
                      ]),
                    ),
                    { padding: [48, 48], maxZoom: 19 },
                  )
                }
              >
                Phóng to khu vực này
              </button>
            </div>
          )}
          {selectedListing ? (
            <SavedMapListingDetails key={selectedListing.id} listing={selectedListing} />
          ) : (
            <div className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-slate-50 p-5 text-center">
              <MapPin size={24} className="text-navy" aria-hidden="true" />
              <p className="text-sm font-medium text-navy">Chọn một điểm trên bản đồ</p>
              <p className="text-xs leading-5 text-muted">
                Ảnh, giá thuê và địa chỉ đầy đủ sẽ hiện tại đây.
              </p>
            </div>
          )}
        </div>
      </div>
      <p className="text-xs text-muted">
        Các tin ở gần nhau được gom thành nhóm. Phóng to hoặc chọn tên tin để xem từng căn.
      </p>
      {remote.page < remote.totalPages && (
        <button type="button" disabled={loading} onClick={loadMore} className="button-primary">
          {loading ? 'Đang tải thêm…' : 'Tải thêm vị trí đã lưu'}
        </button>
      )}
    </section>
  );
}
