'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { WorkplaceListing, WorkplaceLocation } from './types';
import 'leaflet/dist/leaflet.css';

function shortPrice(n: number) {
  return (n / 1000000).toFixed(1).replace('.0', '').replace('.', ',') + 'tr';
}

function pinIcon(price: number, active: boolean) {
  return L.divIcon({
    className: `dwell-pin${active ? ' is-active' : ''}`,
    html: `<span class="pin-price">${shortPrice(price)}</span>`,
    iconSize: [52, 26],
    iconAnchor: [26, 13],
  });
}

function clusterIcon(count: number) {
  return L.divIcon({
    className: 'dwell-pin pin-cluster',
    html: `<span class="pin-price">+${count}</span>`,
    iconSize: [44, 26],
    iconAnchor: [22, 13],
  });
}

function companyIcon() {
  return L.divIcon({
    className: 'dwell-pin',
    html: `
      <div class="flex flex-col items-center">
        <span class="mb-1 whitespace-nowrap rounded-[4px] bg-[#193158] px-1.5 py-[2px] text-[10.5px] font-medium text-white shadow-sm">
          Công ty của bạn
        </span>
        <span class="flex h-8 w-8 items-center justify-center rounded-full bg-[#193158] text-white ring-2 ring-white shadow">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/>
            <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/>
            <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/>
            <path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>
          </svg>
        </span>
      </div>
    `,
    iconSize: [120, 54],
    iconAnchor: [60, 54],
  });
}

export default function WorkplaceMap({
  place,
  rooms,
  selectedId,
  onSelect,
  onFailure,
  onReady,
  recenter,
  fitAll,
  radiusKm,
}: {
  place: WorkplaceLocation;
  rooms: WorkplaceListing[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onFailure: () => void;
  onReady: () => void;
  recenter: number;
  fitAll: boolean;
  radiusKm: number;
}) {
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const pinsRef = useRef<Record<string, L.Marker>>({});

  const selectRef = useRef(onSelect);
  const failRef = useRef(onFailure);
  const readyRef = useRef(onReady);

  useEffect(() => {
    selectRef.current = onSelect;
    failRef.current = onFailure;
    readyRef.current = onReady;
  }, [onSelect, onFailure, onReady]);

  // Initialize map
  useEffect(() => {
    if (!host.current) return;
    const instance = L.map(host.current, {
      zoomControl: true,
      scrollWheelZoom: true,
      doubleClickZoom: true,
      touchZoom: true,
      minZoom: 5,
      maxZoom: 20,
      attributionControl: true,
    }).setView([place.lat, place.lng], 13);

    map.current = instance;
    layer.current = L.layerGroup().addTo(instance);

    const tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxNativeZoom: 19,
      maxZoom: 20,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(instance);

    let failures = 0;
    let loaded = 0;
    tiles.on('tileload', () => {
      loaded++;
      readyRef.current();
    });
    tiles.on('tileerror', () => {
      failures++;
      if (failures > 6 && !loaded) failRef.current();
    });

    const timeout = window.setTimeout(() => {
      if (!loaded) failRef.current();
    }, 12000);

    instance.on('click', () => selectRef.current(null));

    const observer = new ResizeObserver(() => {
      if (!host.current?.clientWidth || !host.current?.clientHeight) return;
      instance.invalidateSize({ animate: false });
    });
    observer.observe(host.current);

    return () => {
      clearTimeout(timeout);
      observer.disconnect();
      instance.remove();
      map.current = null;
      layer.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update markers, radius and company pin
  useEffect(() => {
    const instance = map.current;
    const group = layer.current;
    if (!instance || !group) return;

    group.clearLayers();
    pinsRef.current = {};

    // Selected search radius
    L.circle([place.lat, place.lng], {
      radius: radiusKm * 1000,
      color: '#193158',
      weight: 1.5,
      fillColor: '#0F7A4D',
      fillOpacity: 0.07,
      interactive: false,
    }).addTo(group);

    // Company marker
    const company = L.marker([place.lat, place.lng], {
      icon: companyIcon(),
      zIndexOffset: -500,
      keyboard: false,
    }).addTo(group);
    company.bindPopup(`<b>Công ty của bạn</b><br>${place.name}`);

    // Group close rooms into clusters
    const clusters = new Map<string, WorkplaceListing[]>();
    for (const room of rooms) {
      if (typeof room.facts.lat !== 'number' || typeof room.facts.lng !== 'number') continue;
      const key = `${Math.floor(room.facts.lat / 0.006)},${Math.floor(room.facts.lng / 0.0065)}`;
      clusters.set(key, [...(clusters.get(key) ?? []), room]);
    }

    for (const groupRooms of clusters.values()) {
      const latlng: [number, number] =
        groupRooms.length === 1
          ? [groupRooms[0].facts.lat!, groupRooms[0].facts.lng!]
          : [
              groupRooms.reduce((s, x) => s + x.facts.lat!, 0) / groupRooms.length,
              groupRooms.reduce((s, x) => s + x.facts.lng!, 0) / groupRooms.length,
            ];

      if (groupRooms.length > 1) {
        const marker = L.marker(latlng, {
          icon: clusterIcon(groupRooms.length),
        }).addTo(group);

        const container = document.createElement('div');
        container.className = 'space-y-1.5 p-1 text-left';
        for (const room of groupRooms) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'block w-full rounded-[6px] px-2 py-1.5 text-left hover:bg-[#F7F8FA]';
          btn.innerHTML = `
            <span class="num font-semibold text-[#193158]">${room.listing.basePriceMonthly.toLocaleString('vi-VN')} đ/tháng</span><br>
            <span class="text-[12px] text-[#475467] line-clamp-1">${room.listing.title}</span><br>
            <span class="num text-[11px] text-[#98A2B3]">${room.listing.id} · Cách công ty ${room.distance.toFixed(1).replace('.', ',')} km</span>
          `;
          btn.addEventListener('click', () => {
            selectRef.current(room.listing.id);
            instance.closePopup();
          });
          container.appendChild(btn);
        }
        marker.bindPopup(container, { maxWidth: 260 });
      } else {
        const room = groupRooms[0];
        const active = selectedId === room.listing.id;
        const marker = L.marker(latlng, {
          icon: pinIcon(room.listing.basePriceMonthly, active),
          riseOnHover: true,
          zIndexOffset: active ? 800 : 0,
        }).addTo(group);

        pinsRef.current[room.listing.id] = marker;
        marker.on('click', () => {
          selectRef.current(room.listing.id);
        });
      }
    }

    // Pan to selected pin if any
    if (selectedId && pinsRef.current[selectedId]) {
      const pin = pinsRef.current[selectedId];
      const room = rooms.find((r) => r.listing.id === selectedId);
      if (room) {
        pin.setIcon(pinIcon(room.listing.basePriceMonthly, true));
      }
    }
  }, [place, radiusKm, rooms, selectedId]);

  // Recenter / fitAll logic
  useEffect(() => {
    const instance = map.current;
    if (!instance) return;

    if (fitAll) {
      const pts: [number, number][] = rooms
        .filter((r) => typeof r.facts.lat === 'number' && typeof r.facts.lng === 'number')
        .map((r) => [r.facts.lat!, r.facts.lng!]);
      pts.push([place.lat, place.lng]);

      if (pts.length > 1) {
        const bounds = L.latLngBounds(pts);
        instance.fitBounds(bounds.pad(0.18), { animate: true });
      } else {
        instance.setView([place.lat, place.lng], 13, { animate: true });
      }
    } else {
      instance.setView([place.lat, place.lng], 14, { animate: true });
    }
  }, [place, recenter, fitAll, rooms]);

  return (
    <div
      ref={host}
      role="region"
      aria-label={`Bản đồ phòng trong bán kính ${radiusKm} km quanh công ty`}
      className="h-full w-full"
    />
  );
}
