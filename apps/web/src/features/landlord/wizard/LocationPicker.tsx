'use client';
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { createLocationPinIcon } from '@/components/ui/map-location-pin';
export default function LocationPicker({
  latitude,
  longitude,
  onPick,
  center,
}: {
  latitude?: number;
  longitude?: number;
  onPick: (lat: number, lng: number) => void;
  center?: { latitude: number; longitude: number; zoom: number };
}) {
  const host = useRef<HTMLDivElement>(null);
  const pick = useRef(onPick);
  const initial = useRef({ latitude, longitude });
  const mapRef = useRef<L.Map | null>(null);
  const marker = useRef<L.Marker | null>(null);
  useEffect(() => {
    pick.current = onPick;
  }, [onPick]);
  useEffect(() => {
    if (!host.current) return;
    const point = initial.current;
    const selected = Number.isFinite(point.latitude) && Number.isFinite(point.longitude);
    const center: L.LatLngExpression = selected
      ? [point.latitude!, point.longitude!]
      : [10.7769, 106.7009];
    const map = L.map(host.current, { scrollWheelZoom: false }).setView(center, selected ? 17 : 12);
    mapRef.current = map;
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    }).addTo(map);
    if (selected) marker.current = L.marker(center, { icon: createLocationPinIcon() }).addTo(map);
    map.on('click', (event: L.LeafletMouseEvent) => {
      if (marker.current) marker.current.setLatLng(event.latlng);
      else marker.current = L.marker(event.latlng, { icon: createLocationPinIcon() }).addTo(map);
      pick.current(event.latlng.lat, event.latlng.lng);
    });
    const observer = new ResizeObserver(() => map.invalidateSize({ pan: false }));
    observer.observe(host.current);
    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      marker.current = null;
    };
  }, []);
  useEffect(() => {
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      marker.current?.remove();
      marker.current = null;
    } else if (mapRef.current) {
      mapRef.current.setView([latitude!, longitude!], Math.max(17, mapRef.current.getZoom()));
      if (marker.current) marker.current.setLatLng([latitude!, longitude!]);
      else
        marker.current = L.marker([latitude!, longitude!], { icon: createLocationPinIcon() }).addTo(
          mapRef.current,
        );
    }
  }, [latitude, longitude]);
  useEffect(() => {
    if (center && mapRef.current)
      mapRef.current.setView([center.latitude, center.longitude], center.zoom);
  }, [center]);
  return (
    <div
      ref={host}
      role="region"
      aria-label="Chọn vị trí căn trọ trên bản đồ"
      className="relative z-0 h-[280px] w-full overflow-hidden rounded-xl border border-border sm:h-[400px] lg:h-[460px]"
    />
  );
}
