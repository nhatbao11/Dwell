import type { RentalListing } from '@dwell/types';

/** Prefer the publisher's pin; legacy listings can still open their full address. */
export function googleMapsLinks(location: RentalListing['location'], address: string) {
  const hasPoint =
    location &&
    Number.isFinite(location.latitude) &&
    Math.abs(location.latitude) <= 90 &&
    Number.isFinite(location.longitude) &&
    Math.abs(location.longitude) <= 180;
  const query = hasPoint ? `${location.latitude},${location.longitude}` : address.trim();
  if (!query) return null;
  return {
    embed: `https://www.google.com/maps?${new URLSearchParams({ q: query, z: '16', hl: 'vi', output: 'embed' })}`,
    open: `https://www.google.com/maps/search/?${new URLSearchParams({ api: '1', query })}`,
    directions: `https://www.google.com/maps/dir/?${new URLSearchParams({ api: '1', destination: query })}`,
    hasPoint: Boolean(hasPoint),
  };
}
