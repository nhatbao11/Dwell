import { findProvince, VIETNAM_PROVINCES } from '../config/search-options';

/** Province routes are finite; unknown places never create arbitrary SEO pages. */
export function provinceSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/^(thanh pho|tinh)\s+/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function rentalProvinceBySlug(slug: string) {
  // Retired public URL: do not render it or advertise it to crawlers again.
  if (slug === 'ho-chi-minh') return undefined;
  return VIETNAM_PROVINCES.find((province) => provinceSlug(province.name) === slug);
}

export function rentalProvinceHref(nameOrCode: string): string | null {
  const province = findProvince(nameOrCode);
  const slug = province && provinceSlug(province.name);
  return slug && rentalProvinceBySlug(slug) ? `/khu-vuc/${slug}` : null;
}

export function rentalProvincePageHref(path: string, page = 1): string {
  return page > 1 ? `${path}?page=${page}` : path;
}
