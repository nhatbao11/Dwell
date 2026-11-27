export function formatMoney(amount: number | null): string {
  if (amount === null) return 'Chưa cung cấp';
  return `${new Intl.NumberFormat('vi-VN').format(amount)} đ`;
}

/** Rental charges distinguish an explicit zero from an unknown amount. */
export function formatRentalCost(amount: number | null, suffix = ''): string {
  if (amount === 0) return 'Miễn phí';
  return `${formatMoney(amount)}${amount === null ? '' : suffix}`;
}

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date(value));
}

/** Format the quoted price without pretending that a negotiable listing is free. */
export function formatListingPrice(listing: {
  basePriceMonthly: number | null;
  priceLabel?: string | null;
}): string {
  return listing.basePriceMonthly === null
    ? listing.priceLabel || 'Thương lượng'
    : formatMoney(listing.basePriceMonthly);
}
export function formatDraftPrice(value: string): string {
  return value.trim()
    ? formatListingPrice({
        basePriceMonthly: /^\d+$/.test(value.trim()) ? Number(value) : null,
        priceLabel: value.trim(),
      })
    : 'Chưa cung cấp';
}
