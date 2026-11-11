/** Public Web URLs. Kept independent of feature components and data sources. */
export function listingSearchHref(
  district?: string,
  propertyType?: string,
  typeLabel?: string,
  province?: string,
): string {
  const params = new URLSearchParams();
  if (province) params.set('province', province);
  if (district) params.set('district', district);
  if (propertyType) params.set('propertyType', propertyType);
  if (typeLabel) params.set('typeLabel', typeLabel);
  return `/search${params.size ? `?${params}` : ''}`;
}

export function roomDetailsHref(id: string): string {
  return `/rooms/${encodeURIComponent(id)}`;
}

export function contactMessagesHref(conversationId?: string): string {
  return `/account/messages${conversationId ? `?conversation=${encodeURIComponent(conversationId)}` : ''}`;
}

export function viewingAppointmentsHref(viewingId?: string): string {
  return `/account/viewings${viewingId ? `?viewing=${encodeURIComponent(viewingId)}` : ''}`;
}
