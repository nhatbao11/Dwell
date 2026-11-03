'use client';
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { WorkplaceListing, WorkplaceLocation } from './types';
import { RADIUS_KM } from './filter';
import 'leaflet/dist/leaflet.css';
export default function WorkplaceMap({
  place,
  rooms,
  selectedId,
  onSelect,
  onFailure,
  onReady,
  recenter,
  fitAll,
}: {
  place: WorkplaceLocation;
  rooms: WorkplaceListing[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onFailure: () => void;
  onReady: () => void;
  recenter: number;
  fitAll: boolean;
}) {
  const host = useRef<HTMLDivElement>(null),
    map = useRef<L.Map | null>(null),
    layer = useRef<L.LayerGroup | null>(null);
  const selectRef = useRef(onSelect),
    failRef = useRef(onFailure),
    readyRef = useRef(onReady);
  useEffect(() => {
    selectRef.current = onSelect;
    failRef.current = onFailure;
    readyRef.current = onReady;
  }, [onSelect, onFailure, onReady]);
  useEffect(() => {
    if (!host.current) return;
    const instance = L.map(host.current, { zoomControl: false, scrollWheelZoom: false }).setView(
      [place.lat, place.lng],
      12,
    );
    map.current = instance;
    layer.current = L.layerGroup().addTo(instance);
    L.control
      .zoom({ position: 'topright', zoomInTitle: 'Phóng to', zoomOutTitle: 'Thu nhỏ' })
      .addTo(instance);
    const tiles = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 18,
        attribution:
          'Tiles © Esri, HERE, Garmin · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>',
      },
    ).addTo(instance);
    let failures = 0,
      loaded = 0;
    tiles.on('tileload', () => {
      loaded++;
      readyRef.current();
    });
    tiles.on('tileerror', () => {
      failures++;
      if (failures > 5 && !loaded) failRef.current();
    });
    const timeout = window.setTimeout(() => {
      if (!loaded) failRef.current();
    }, 12000);
    instance.on('click', () => selectRef.current(null));
    const observer = new ResizeObserver(() => {
      if (!host.current?.clientWidth || !host.current?.clientHeight) return;
      instance.invalidateSize({ animate: false });
      instance.fitBounds(L.latLng(place.lat, place.lng).toBounds(RADIUS_KM * 2000), {
        padding: [18, 18],
        animate: false,
      });
    });
    observer.observe(host.current);
    return () => {
      clearTimeout(timeout);
      observer.disconnect();
      instance.remove();
      map.current = null;
      layer.current = null;
    };
    // Each company has a distinct component instance; filters keep the viewport intact.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const instance = map.current,
      group = layer.current;
    if (!instance || !group) return;
    group.clearLayers();
    L.circle([place.lat, place.lng], {
      radius: RADIUS_KM * 1000,
      color: '#193158',
      weight: 1.5,
      fillColor: '#5e8b83',
      fillOpacity: 0.13,
      interactive: false,
    }).addTo(group);
    const company = L.divIcon({
      className: 'workplace-company',
      html: '<span>▣ Công ty của bạn</span>',
      iconSize: [120, 28],
      iconAnchor: [-8, -15],
    });
    const center = L.marker([place.lat, place.lng], {
      icon: company,
      title: place.name,
      alt: 'Công ty của bạn',
      zIndexOffset: 1000,
    }).addTo(group);
    const label = document.createElement('div');
    label.textContent = `${place.name} · ${place.address}`;
    center.bindPopup(label);
    const groups = new Map<string, WorkplaceListing[]>();
    for (const room of rooms) {
      const key = `${room.facts.lat},${room.facts.lng}`;
      groups.set(key, [...(groups.get(key) ?? []), room]);
    }
    for (const items of groups.values()) {
      const first = items[0],
        active = items.some((r) => r.listing.id === selectedId);
      const price = (first.listing.basePriceMonthly / 1e6).toLocaleString('vi-VN');
      const marker = L.marker([first.facts.lat!, first.facts.lng!], {
        icon: L.divIcon({
          className: `workplace-pin${active ? ' is-selected' : ''}`,
          html: items.length > 1 ? `<span>${items.length} phòng</span>` : `<span>${price}tr</span>`,
          iconSize: [58, 28],
          iconAnchor: [29, 14],
        }),
        title: items.length > 1 ? `${items.length} phòng cùng vị trí` : first.listing.title,
        alt: items.length > 1 ? 'Chọn phòng trong cụm' : first.listing.title,
        riseOnHover: true,
        zIndexOffset: active ? 800 : 0,
      }).addTo(group);
      if (items.length === 1) marker.on('click', () => selectRef.current(first.listing.id));
      else {
        const content = document.createElement('div');
        content.className = 'workplace-cluster-list';
        for (const room of items) {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = `${(room.listing.basePriceMonthly / 1e6).toLocaleString('vi-VN')} triệu · ${room.listing.title}`;
          button.addEventListener('click', () => {
            selectRef.current(room.listing.id);
            instance.closePopup();
          });
          content.appendChild(button);
        }
        marker.bindPopup(content, { maxWidth: 270 });
      }
    }
  }, [place, rooms, selectedId]);
  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    const bounds = L.latLng(place.lat, place.lng).toBounds(RADIUS_KM * 2000);
    if (fitAll) instance.fitBounds(bounds, { padding: [18, 18], animate: false });
    else instance.setView([place.lat, place.lng], 12, { animate: false });
  }, [place, recenter, fitAll]);
  return (
    <div
      ref={host}
      role="region"
      aria-label="Bản đồ phòng trong bán kính 5 km quanh công ty"
      className="h-full w-full"
    />
  );
}
