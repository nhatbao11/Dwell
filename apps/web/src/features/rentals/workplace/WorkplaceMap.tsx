'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { WorkplaceListing, WorkplaceLocation } from './types';
import 'leaflet/dist/leaflet.css';

function shortPrice(n: number | null) {
  if (n === null) return 'Thương lượng';
  return (n / 1000000).toFixed(1).replace('.0', '').replace('.', ',') + ' tr';
}

function pinIcon(price: number | null, active: boolean) {
  return L.divIcon({
    className: `dwell-pin${active ? ' is-active' : ''}`,
    html: `<span class="pin-price">${shortPrice(price)}</span>`,
    iconSize: [64, 34],
    iconAnchor: [32, 34],
  });
}

function companyIcon() {
  return L.divIcon({
    className: 'dwell-pin',
    html: `
      <div class="flex flex-col items-center">
        <span class="mb-1 whitespace-nowrap rounded-md bg-[#193158] px-2 py-0.5 text-[11px] font-semibold text-white shadow-md">
          Vị trí đã chọn
        </span>
        <span class="flex h-8 w-8 items-center justify-center rounded-full bg-[#193158] text-[#FDCB27] ring-2 ring-white shadow-md">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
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
      zIndexOffset: -200,
      keyboard: false,
    }).addTo(group);
    company.bindPopup(`<b>Vị trí đã chọn</b><br>${place.name}`);

    // Group only identical/near-identical coordinates so every room pin renders visually on the map
    const sameSpotGroups = new Map<string, WorkplaceListing[]>();
    for (const room of rooms) {
      if (typeof room.facts.lat !== 'number' || typeof room.facts.lng !== 'number') continue;
      const key = `${Math.round(room.facts.lat * 2500)},${Math.round(room.facts.lng * 2500)}`;
      sameSpotGroups.set(key, [...(sameSpotGroups.get(key) ?? []), room]);
    }

    for (const groupRooms of sameSpotGroups.values()) {
      groupRooms.forEach((room, index) => {
        const baseLat = room.facts.lat!;
        const baseLng = room.facts.lng!;
        const angle = (2 * Math.PI * index) / groupRooms.length;
        const offset = groupRooms.length > 1 ? 0.00038 : 0;
        const latlng: [number, number] = [
          baseLat + Math.sin(angle) * offset,
          baseLng + Math.cos(angle) * offset,
        ];

        const active = selectedId === room.listing.id;
        const marker = L.marker(latlng, {
          icon: pinIcon(room.listing.basePriceMonthly, active),
          riseOnHover: true,
          zIndexOffset: active ? 1000 : 100 + index,
        }).addTo(group);

        pinsRef.current[room.listing.id] = marker;
        marker.on('click', (event) => {
          L.DomEvent.stopPropagation(event);
          selectRef.current(room.listing.id);
          instance.panTo(latlng, { animate: true });
        });
      });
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
