'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { createLocationPinIcon } from '@/components/ui/map-location-pin';

export default function WorkplaceLocationPicker({
  latitude,
  longitude,
  zoom,
  point,
  onChange,
}: {
  latitude: number;
  longitude: number;
  zoom: number;
  point: { lat: number; lng: number } | null;
  onChange: (latitude: number, longitude: number) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const changeRef = useRef(onChange);
  const internalUpdate = useRef(false);

  useEffect(() => {
    changeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!host.current) return;
    const map = L.map(host.current, {
      zoomControl: true,
      scrollWheelZoom: true,
      doubleClickZoom: true,
      touchZoom: true,
      maxZoom: 20,
    }).setView([latitude, longitude], zoom);
    mapRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxNativeZoom: 19,
      maxZoom: 20,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    map.on('click', (event) => {
      internalUpdate.current = true;
      changeRef.current(event.latlng.lat, event.latlng.lng);
    });

    const observer = new ResizeObserver(() => map.invalidateSize({ animate: false }));
    observer.observe(host.current);
    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // The point is synchronized by the update effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    mapRef.current?.setView([latitude, longitude], zoom, { animate: true });
  }, [latitude, longitude, zoom]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!point) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    if (!markerRef.current) {
      const marker = L.marker([point.lat, point.lng], {
        icon: createLocationPinIcon(),
        draggable: true,
        autoPan: true,
      }).addTo(map);
      markerRef.current = marker;
      marker.on('dragend', () => {
        const position = marker.getLatLng();
        internalUpdate.current = true;
        changeRef.current(position.lat, position.lng);
      });
    } else markerRef.current.setLatLng([point.lat, point.lng]);
    if (!internalUpdate.current) map.setView([point.lat, point.lng], 17);
    internalUpdate.current = false;
  }, [point]);

  return (
    <div ref={host} className="h-full w-full" aria-label="Chọn vị trí tìm phòng trên bản đồ" />
  );
}
