import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import type { ListingDraftDto } from "./listings.dto.js";

@Injectable()
export class GeocodingService {
  async locate(draft: ListingDraftDto) {
    // Permanent geocoding is explicit: temporary Mapbox results cannot be stored in DB.
    if (
      !process.env.MAPBOX_GEOCODING_TOKEN ||
      process.env.MAPBOX_PERMANENT_GEOCODING !== "true"
    )
      throw new ServiceUnavailableException(
        "Chưa cấu hình dịch vụ xác định vị trí. Bản nháp vẫn được lưu.",
      );
    const url = new URL("https://api.mapbox.com/search/geocode/v6/forward");
    url.search = new URLSearchParams({
      q: [
        draft.address,
        draft.ward,
        draft.district,
        draft.province,
        "Việt Nam",
      ].join(", "),
      country: "vn",
      types: "address",
      limit: "1",
      permanent: "true",
      access_token: process.env.MAPBOX_GEOCODING_TOKEN,
    }).toString();
    let response: Response;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    } catch {
      throw new ServiceUnavailableException(
        "Dịch vụ vị trí tạm thời gián đoạn.",
      );
    }
    if (!response.ok)
      throw new ServiceUnavailableException(
        "Không xác định được vị trí lúc này.",
      );
    const data = (await response.json()) as {
      features?: { geometry?: { coordinates?: number[] } }[];
    };
    const point = data.features?.[0]?.geometry?.coordinates;
    if (
      !point ||
      point.length !== 2 ||
      !point.every(Number.isFinite) ||
      point[0] < -180 ||
      point[0] > 180 ||
      point[1] < -90 ||
      point[1] > 90
    )
      throw new BadRequestException(
        "Không tìm thấy địa chỉ cụ thể. Kiểm tra lại số nhà và tên đường.",
      );
    return { longitude: point[0], latitude: point[1] };
  }
}
