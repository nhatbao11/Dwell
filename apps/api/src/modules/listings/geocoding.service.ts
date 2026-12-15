import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import type { ListingDraftDto, LocationQueryDto } from "./listings.dto.js";
import type { ListingLocation } from "@dwell/types";
import { AdministrativeUnitsService } from "./administrative-units.service.js";

type Feature = {
  geometry?: { coordinates?: number[] };
  properties?: {
    type?: string;
    name?: string;
    street?: string;
    housenumber?: string;
    countrycode?: string;
    osm_key?: string;
    city?: string;
    district?: string;
    state?: string;
    postcode?: string;
  };
};
const validPoint = (lat: number, lng: number) =>
  Number.isFinite(lat) &&
  Number.isFinite(lng) &&
  lat >= 7 &&
  lat <= 24 &&
  lng >= 100 &&
  lng <= 118;
const failure = (message: string) =>
  new BadRequestException({ code: "LOCATION_REQUIRED", message });
const addressKey = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/đ/g, "d")
    .replace(/^duong\s+/, "")
    .replace(/[^a-z0-9]/g, "");

// House and alley numbers are often absent from the provider's index.
// Keep numbered road names such as "Đường số 8" intact.
const streetSearch = (address: string) =>
  address
    .trim()
    .replace(
      /^(?:(?:số(?:\s+nhà)?|so(?:\s+nha)?|hẻm|hem|ngõ|ngo|ngách|ngach)\s+)?\d+[\p{L}\d/.-]*\s+/iu,
      "",
    )
    .replace(/^(?:đường|duong)\s+(?!(?:số|so)(?:\s|$))/iu, "")
    .trim();

@Injectable()
export class GeocodingService {
  constructor(private readonly administrative: AdministrativeUnitsService) {}
  private readonly cache = new Map<
    string,
    { expires: number; value: ListingLocation }
  >();
  // Cache and coalesce provider calls; keep public-demo traffic modest across users
  // in this API process. Multiple API replicas should point to a private Photon instance.
  private readonly results = new Map<
    string,
    { expires: number; value: { features: Feature[] } }
  >();
  private readonly inFlight = new Map<
    string,
    Promise<{ features: Feature[] }>
  >();
  private tail: Promise<unknown> = Promise.resolve();
  private nextRequestAt = 0;
  private async photon(url: URL): Promise<{ features: Feature[] }> {
    const key = url.href;
    const cached = this.results.get(key);
    if (cached && cached.expires > Date.now()) return cached.value;
    const running = this.inFlight.get(key);
    if (running) return running;
    if (this.inFlight.size >= 10)
      throw new ServiceUnavailableException(
        "Dịch vụ địa chỉ đang bận. Vui lòng thử lại.",
      );
    const job = this.tail.then(async () => {
      const delay = this.nextRequestAt - Date.now();
      if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
      this.nextRequestAt = Date.now() + 1000;
      try {
        const response = await fetch(url, {
          signal: AbortSignal.timeout(10000),
          headers: {
            "User-Agent": "Dwell/1.0 (rental listing location)",
            "Accept-Language": "vi",
            Accept: "application/json",
          },
        });
        if (!response.ok) throw new Error("Photon unavailable");
        const value = (await response.json()) as { features: Feature[] };
        if (!Array.isArray(value.features))
          throw new Error("Invalid Photon response");
        if (value.features.length) {
          if (this.results.size >= 500)
            this.results.delete(this.results.keys().next().value!);
          this.results.set(key, { expires: Date.now() + 300000, value });
        }
        return value;
      } catch {
        throw new ServiceUnavailableException(
          "Dịch vụ địa chỉ tạm gián đoạn. Vui lòng thử lại; vị trí chưa được xác nhận.",
        );
      }
    });
    this.inFlight.set(key, job);
    this.tail = job.catch(() => undefined);
    try {
      return await job;
    } finally {
      this.inFlight.delete(key);
    }
  }
  async searchWorkplaces(query: string) {
    let url: URL;
    try {
      const base = new URL(
        process.env.PHOTON_BASE_URL || "https://photon.komoot.io",
      );
      if (
        !["https:", "http:"].includes(base.protocol) ||
        base.username ||
        base.password ||
        base.search ||
        base.hash
      )
        throw new Error("Invalid Photon URL");
      url = new URL(`${base.href.replace(/\/$/, "")}/api/`);
    } catch {
      throw new ServiceUnavailableException(
        "Cấu hình dịch vụ địa chỉ chưa hợp lệ.",
      );
    }
    url.search = new URLSearchParams({
      q: query.trim(),
      limit: "8",
      countrycode: "VN",
      lang: "vi",
    }).toString();
    const data = await this.photon(url);
    return data.features.flatMap((feature) => {
      const point = feature.geometry?.coordinates;
      const p = feature.properties;
      if (!p || !point || !validPoint(point[1], point[0])) return [];
      const name =
        p.name || [p.housenumber, p.street].filter(Boolean).join(" ");
      if (!name) return [];
      const address = [
        [p.housenumber, p.street].filter(Boolean).join(" "),
        p.district,
        p.city,
        p.state,
      ]
        .filter((part, index, values) => part && values.indexOf(part) === index)
        .join(", ");
      return [
        {
          name,
          address: address || name,
          latitude: point[1],
          longitude: point[0],
        },
      ];
    });
  }
  async resolve(query: LocationQueryDto): Promise<ListingLocation> {
    const verifying = query.mode === "verify";
    const reverse = query.mode !== "forward";
    if (
      (reverse && !validPoint(query.latitude!, query.longitude!)) ||
      ((!reverse || verifying) &&
        (!query.address?.trim() || query.address.trim().length < 5))
    )
      throw failure(
        "Nhập địa chỉ chi tiết hoặc chọn vị trí trong khu vực Việt Nam.",
      );
    // Map interactions resolve administrative areas only. A street/house number
    // remains owner-provided and does not need to exist in Photon.
    if (reverse) {
      const units = verifying
        ? await this.administrative.check(
            query.latitude!,
            query.longitude!,
            query.province || "",
            query.ward || "",
          )
        : await this.administrative.at(query.latitude!, query.longitude!);
      const address = verifying ? query.address!.trim() : "";
      return {
        latitude: query.latitude!,
        longitude: query.longitude!,
        address,
        province: units.province.name,
        ward: units.ward.name,
        district: "",
        label: [address, units.ward.name, units.province.name]
          .filter(Boolean)
          .join(", "),
        precision: "area",
      };
    }
    const selected = this.administrative.pair(
      query.province || "",
      query.ward || "",
    );
    const key = JSON.stringify(query);
    const hit = this.cache.get(key);
    if (hit && hit.expires > Date.now()) return hit.value;
    let url: URL;
    try {
      const base = new URL(
        process.env.PHOTON_BASE_URL || "https://photon.komoot.io",
      );
      if (
        !["https:", "http:"].includes(base.protocol) ||
        base.username ||
        base.password ||
        base.search ||
        base.hash
      )
        throw new Error("Invalid Photon URL");
      url = new URL(`${base.href.replace(/\/$/, "")}/api/`);
    } catch {
      throw new ServiceUnavailableException(
        "Cấu hình dịch vụ địa chỉ chưa hợp lệ.",
      );
    }
    const params = new URLSearchParams({ limit: "8" });
    params.append("layer", "house");
    params.append("layer", "street");
    const bounds = await this.administrative.bounds(
      selected.province.name,
      selected.ward.name,
    );
    params.set("q", query.address!.trim());
    params.set("countrycode", "VN");
    params.set("bbox", bounds.join(","));
    if (selected.ward.latitude != null && selected.ward.longitude != null) {
      params.set("lat", String(selected.ward.latitude));
      params.set("lon", String(selected.ward.longitude));
      params.set("zoom", "15");
    }
    const requestedAddress = query.address!.trim();
    const street = streetSearch(requestedAddress);
    const searches = [...new Set([requestedAddress, street].filter(Boolean))];
    for (const [attempt, search] of searches.entries()) {
      params.set("q", search);
      if (attempt > 0) {
        params.delete("layer");
        params.append("layer", "street");
      }
      url.search = params.toString();
      const data = await this.photon(url);
      for (const feature of data.features || []) {
        const p = feature.properties;
        const point = feature.geometry?.coordinates;
        if (
          !p ||
          p.countrycode?.toUpperCase() !== "VN" ||
          !["house", "street"].includes(p.type || "") ||
          (attempt > 0 && p.type !== "street") ||
          !point ||
          !validPoint(point[1], point[0])
        )
          continue;
        // Photon POI names are not street addresses. Only map street/house fields.
        const street = p.street || (p.type === "street" ? p.name : "");
        if (!street) continue;
        const address = [p.housenumber, street].filter(Boolean).join(" ");
        if (!addressKey(query.address!).includes(addressKey(street))) continue;
        if (p.housenumber) {
          const requestedNumber =
            query.address!.match(/^\s*(\d+[\w/.-]*)\s/)?.[1];
          if (
            requestedNumber &&
            requestedNumber.toLowerCase() !== p.housenumber.toLowerCase()
          )
            continue;
        }
        const [lng, lat] = point;
        let units;
        try {
          units = await this.administrative.check(
            lat,
            lng,
            selected.province.name,
            selected.ward.name,
          );
        } catch (error) {
          if (error instanceof ServiceUnavailableException) throw error;
          continue;
        }
        const value: ListingLocation = {
          latitude: lat,
          longitude: lng,
          address,
          province: units.province.name,
          ward: units.ward.name,
          district: "",
          label: [address, units.ward.name, units.province.name].join(", "),
          precision: p.housenumber ? "address" : "street",
        };
        if (this.cache.size >= 500)
          this.cache.delete(this.cache.keys().next().value!);
        this.cache.set(key, { expires: Date.now() + 300000, value });
        return value;
      }
    }
    throw failure(
      "Chưa tìm thấy địa chỉ trong phường/xã đã chọn. Kiểm tra lại địa chỉ hoặc chạm bản đồ để chọn đúng căn nhà.",
    );
  }
  async locate(draft: ListingDraftDto) {
    if (
      draft.locationConfirmed !== true ||
      !validPoint(draft.latitude!, draft.longitude!)
    )
      throw failure("Chọn và xác nhận vị trí căn trọ trên bản đồ.");
    if (!draft.address?.trim() || draft.address.trim().length < 5)
      throw failure(
        "Địa chỉ chi tiết là bắt buộc. Nhập số nhà, hẻm và tên đường hoặc thôn/ấp.",
      );
    await this.resolve({
      mode: "verify",
      latitude: draft.latitude,
      longitude: draft.longitude,
      address: draft.address,
      province: draft.province,
      ward: draft.ward,
    });
    return { latitude: draft.latitude!, longitude: draft.longitude! };
  }
}
