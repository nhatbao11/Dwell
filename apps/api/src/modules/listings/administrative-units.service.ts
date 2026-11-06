import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import type { AdministrativeUnit } from "@dwell/types";

type Polygon = number[][][];
interface Boundary {
  properties: { code: string };
  geometry: { type: string; coordinates: Polygon | Polygon[] };
}
interface Boundaries {
  features: Boundary[];
}
interface Catalog {
  version: string;
  provinces: AdministrativeUnit[];
  wards: AdministrativeUnit[];
}
const catalog = JSON.parse(
  readFileSync(
    new URL("./assets/vietnam-administrative-units.json", import.meta.url),
    "utf8",
  ),
) as Catalog;
const provinces = JSON.parse(
  readFileSync(
    new URL("./assets/vietnam-provinces.geojson", import.meta.url),
    "utf8",
  ),
) as Boundaries;
export const normalizeRegion = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/đ/g, "d")
    .replace(/^(thanh pho|tinh|tp\.?|phuong|xa|dac khu)\s*/i, "")
    .replace(/[^a-z0-9]/g, "");

function inRing(x: number, y: number, ring: number[][]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i],
      [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      inside = !inside;
  }
  return inside;
}
export function containsPoint(
  boundary: Boundary,
  latitude: number,
  longitude: number,
) {
  const polygons =
    boundary.geometry.type === "Polygon"
      ? [boundary.geometry.coordinates as Polygon]
      : boundary.geometry.type === "MultiPolygon"
        ? (boundary.geometry.coordinates as Polygon[])
        : [];
  return polygons.some(
    (rings) =>
      rings.length &&
      inRing(longitude, latitude, rings[0]) &&
      !rings.slice(1).some((ring) => inRing(longitude, latitude, ring)),
  );
}

@Injectable()
export class AdministrativeUnitsService {
  private readonly boundaries = new Map<string, Boundaries>();
  list(provinceCode?: string) {
    if (provinceCode && !catalog.provinces.some((p) => p.code === provinceCode))
      throw new BadRequestException("Tỉnh/thành không hợp lệ.");
    return (
      provinceCode
        ? catalog.wards.filter((w) => w.provinceCode === provinceCode)
        : catalog.provinces
    )
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name, "vi"));
  }
  pair(provinceName: string, wardName: string) {
    const province = catalog.provinces.find(
      (p) => normalizeRegion(p.name) === normalizeRegion(provinceName),
    );
    const ward =
      province &&
      catalog.wards.find(
        (w) =>
          w.provinceCode === province.code &&
          normalizeRegion(w.name) === normalizeRegion(wardName),
      );
    if (!province || !ward)
      throw new BadRequestException({
        code: "LOCATION_REQUIRED",
        message: "Chọn tỉnh/thành và phường/xã theo danh mục hành chính mới.",
      });
    return { province, ward };
  }
  private async wards(provinceCode: string) {
    const hit = this.boundaries.get(provinceCode);
    if (hit) return hit;
    const data = JSON.parse(
      gunzipSync(
        readFileSync(
          new URL(`./assets/wards/${provinceCode}.geojson.gz`, import.meta.url),
        ),
      ).toString("utf8"),
    ) as Boundaries;
    if (
      !Array.isArray(data.features) ||
      !data.features.length ||
      data.features.some(
        (feature) =>
          !catalog.wards.some(
            (ward) =>
              ward.code === feature.properties.code &&
              ward.provinceCode === provinceCode,
          ),
      )
    )
      throw new ServiceUnavailableException(
        "Dữ liệu ranh giới phường/xã chưa hợp lệ.",
      );
    this.boundaries.set(provinceCode, data);
    return data;
  }
  async at(latitude: number, longitude: number) {
    // Province names from map providers may still use pre-merger boundaries.
    // Resolve coordinates against the new polygons instead of trusting those labels.
    const candidates = provinces.features.filter((p) =>
      containsPoint(p, latitude, longitude),
    );
    for (const candidate of candidates) {
      const province = catalog.provinces.find(
        (p) => p.code === candidate.properties.code,
      );
      if (!province) continue;
      const data = await this.wards(province.code);
      const feature = data.features.find((w) =>
        containsPoint(w, latitude, longitude),
      );
      const ward =
        feature &&
        catalog.wards.find(
          (w) =>
            w.code === feature.properties.code &&
            w.provinceCode === province.code,
        );
      if (ward) return { province, ward };
    }
    throw new BadRequestException({
      code: "LOCATION_REQUIRED",
      message:
        "Ghim chưa nằm trong phường/xã hợp lệ tại Việt Nam. Chọn lại vị trí căn nhà.",
    });
  }
  async bounds(
    provinceName: string,
    wardName: string,
  ): Promise<[number, number, number, number]> {
    const { province, ward } = this.pair(provinceName, wardName);
    const data = await this.wards(province.code);
    const feature = data.features.find((w) => w.properties.code === ward.code);
    if (!feature)
      throw new ServiceUnavailableException(
        "Chưa có ranh giới phường/xã đã chọn.",
      );
    const polygons =
      feature.geometry.type === "Polygon"
        ? [feature.geometry.coordinates as Polygon]
        : (feature.geometry.coordinates as Polygon[]);
    const bounds: [number, number, number, number] = [
      Infinity,
      Infinity,
      -Infinity,
      -Infinity,
    ];
    for (const polygon of polygons)
      for (const ring of polygon)
        for (const [x, y] of ring) {
          bounds[0] = Math.min(bounds[0], x);
          bounds[1] = Math.min(bounds[1], y);
          bounds[2] = Math.max(bounds[2], x);
          bounds[3] = Math.max(bounds[3], y);
        }
    if (!bounds.every(Number.isFinite))
      throw new ServiceUnavailableException("Ranh giới phường/xã chưa hợp lệ.");
    return bounds;
  }
  async check(
    latitude: number,
    longitude: number,
    provinceName: string,
    wardName: string,
  ) {
    const expected = this.pair(provinceName, wardName);
    const data = await this.wards(expected.province.code);
    const feature = data.features.find(
      (w) => w.properties.code === expected.ward.code,
    );
    if (!feature || !containsPoint(feature, latitude, longitude))
      throw new BadRequestException({
        code: "LOCATION_REQUIRED",
        message:
          "Vị trí trên bản đồ không thuộc phường/xã đã chọn. Kiểm tra lại địa chỉ và ghim.",
      });
    return expected;
  }
}
