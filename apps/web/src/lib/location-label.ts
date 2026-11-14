interface PublicLocation {
  addressLine?: string;
  ward: string;
  district: string;
  province: string;
}

function uniqueParts(parts: string[]) {
  return parts
    .map((part) =>
      part
        .trim()
        .replace(/^(?:Thành phố|TP\.?)\s+Hồ Chí Minh$/iu, 'TP HCM')
        .replace(/^Thành phố\s+/iu, 'TP '),
    )
    .filter((part, index, all) => part && all.indexOf(part) === index);
}

/** Public two-level label with a legacy district fallback for older listings. */
export function publicAreaLabel(location: PublicLocation) {
  return uniqueParts([location.ward, location.district || location.province]).join(', ');
}

export function fullPublicLocationLabel(location: PublicLocation) {
  return uniqueParts([
    location.addressLine || '',
    location.ward,
    location.district,
    location.province,
  ]).join(', ');
}

export function searchableArea(location: PublicLocation) {
  return location.district.trim() || location.province.trim();
}
