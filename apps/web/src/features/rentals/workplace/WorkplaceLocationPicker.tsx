'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

function pickerIcon() {
  return L.divIcon({
    className: 'dwell-location-picker-pin',
    html: '<span aria-hidden="true"></span>',
    iconSize: [34, 42],
    iconAnchor: [17, 40],
  });
}

export default function WorkplaceLocationPicker({
  latitude,
  longitude,
  zoom,
  onChange,
}: {
  latitude: number;
  longitude: number;
  zoom: number;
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

    const marker = L.marker([latitude, longitude], {
      icon: pickerIcon(),
      draggable: true,
      autoPan: true,
    }).addTo(map);
    markerRef.current = marker;
    marker.on('dragend', () => {
      const point = marker.getLatLng();
      internalUpdate.current = true;
      changeRef.current(point.lat, point.lng);
    });
    map.on('click', (event) => {
      marker.setLatLng(event.latlng);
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
    if (internalUpdate.current) {
      internalUpdate.current = false;
      return;
    }
    const point: L.LatLngExpression = [latitude, longitude];
    markerRef.current?.setLatLng(point);
    mapRef.current?.setView(point, zoom, { animate: true });
  }, [latitude, longitude, zoom]);

  return <div ref={host} className="h-full w-full" aria-label="Chọn vị trí công ty trên bản đồ" />;
}
