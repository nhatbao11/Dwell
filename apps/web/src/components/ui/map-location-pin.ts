import L from 'leaflet';
import './map-location-pin.css';

export function createLocationPinIcon() {
  return L.divIcon({
    className: 'dwell-location-picker-pin',
    html: '<span aria-hidden="true"></span>',
    iconSize: [34, 42],
    iconAnchor: [17, 40],
  });
}
