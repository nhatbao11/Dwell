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
  return VIETNAM_PROVINCES.find((province) => provinceSlug(province.name) === slug);
}

export function rentalProvinceHref(nameOrCode: string): string | null {
  const province = findProvince(nameOrCode);
  return province ? `/khu-vuc/${provinceSlug(province.name)}` : null;
}

export function rentalProvincePageHref(path: string, page = 1): string {
  return page > 1 ? `${path}?page=${page}` : path;
}
