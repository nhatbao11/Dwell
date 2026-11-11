export type { ProvinceOption } from '../config/search-options';
export {
  VIETNAM_PROVINCES,
  normalizeRegion,
  findProvince,
  inferProvinceFromArea,
} from '../config/search-options';

export interface WardOption {
  code: string;
  name: string;
  provinceCode: string;
  latitude?: number;
  longitude?: number;
}
