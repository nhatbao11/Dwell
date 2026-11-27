import { rentalPriceAmount } from "@dwell/types";
import { normalizeListingFees } from "@dwell/types";
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../database/prisma.service.js";
import { PaginatedResult } from "../../common/pagination/paginated-result.js";
import { StorageService } from "./storage.service.js";
import type {
  ListingDraftDto,
  MediaRefDto,
  PublicQueryDto,
} from "./listings.dto.js";

import { ReadCache } from "./read-cache.js";

interface PublicRow {
  thumbnailKey?: string | null;
  videoSeconds?: number | null;
  ownerCreatedAt?: Date;
  activeListingsCount?: number;
  id: string;
  revision: number;
  draft: Prisma.JsonValue;
  media: Prisma.JsonValue;
  cover: number;
  submittedAt: Date;
  latitude?: number;
  longitude?: number;
  distanceKm?: number;
}
@Injectable()
export class PublicListingsService {
  private readonly cache = new ReadCache();
  constructor(
    private readonly db: PrismaService,
    private readonly storage: StorageService,
  ) {}
  private record(row: PublicRow, detailed = true) {
    const d = row.draft as unknown as ListingDraftDto;
    const refs = row.media as unknown as MediaRefDto[];
    const image = (m: MediaRefDto) => ({
      id:
        refs.filter((ref) => ref.assetId === m.assetId).length > 1
          ? `${m.assetId}:${m.slot}`
          : m.assetId,
      src: this.storage.publicUrl(
        !detailed && row.thumbnailKey
          ? row.thumbnailKey
          : `media/${m.assetId}.webp`,
      ),
      alt:
        d.type === "Mặt bằng"
          ? `${d.title} · Mặt bằng cho thuê`
          : `${d.title} · ${m.slot === "photo-2" ? "Nhà vệ sinh" : m.slot === "photo-3" ? "Khu vực bếp" : m.slot === "photo-4" ? "Lối vào" : "Phòng ở"}`,
      credit: "Chủ nhà cung cấp",
      category:
        d.type === "Mặt bằng"
          ? "SPACE"
          : m.slot === "photo-2"
            ? "BATHROOM"
            : m.slot === "photo-3"
              ? "KITCHEN"
              : m.slot === "photo-4"
                ? "ENTRANCE"
                : "LIVING",
    });
    const photos = refs.filter((m) => m.slot !== "video");
    const coverPhoto =
      photos.find((m) => m.slot === `photo-${row.cover}`) || photos[0];
    return {
      id: row.id,
      title: d.title,
      areaSqm: Number(d.area),
      basePriceMonthly: rentalPriceAmount(d.rent),
      priceLabel: rentalPriceAmount(d.rent) === null ? d.rent.trim() : null,
      depositAmount: d.deposit === "" ? null : Number(d.deposit),
      maxTenants: d.type === "Mặt bằng" ? null : Number(d.maxTenants),
      amenities: [...new Set([...(d.amenities || []), ...(d.equipment || [])])],
      property: {
        propertyType:
          d.type === "Mặt bằng"
            ? "COMMERCIAL_SPACE"
            : d.type === "Phòng trọ"
              ? "BOARDING_HOUSE"
              : d.type === "Studio"
                ? "MINI_APARTMENT"
                : d.type === "Villa"
                  ? "VILLA"
                  : d.type === "Biệt thự"
                    ? "MANSION"
                    : "APARTMENT",
        province: d.province,
        district: d.district,
        ward: d.ward,
        addressLine: d.address,
      },
      typeLabel: d.type,
      image: image(coverPhoto!),
      ...(detailed
        ? {
            gallery: [
              coverPhoto!,
              ...photos.filter((photo) => photo !== coverPhoto),
            ].map(image),
            video: refs.find((m) => m.slot === "video")
              ? {
                  url: this.storage.publicUrl(
                    `media/${refs.find((m) => m.slot === "video")!.assetId}.mp4`,
                  ),
                  seconds: row.videoSeconds ?? null,
                }
              : null,
          }
        : {}),
      fees: normalizeListingFees(d.fees).map((f) => ({
        name: f.name,
        kind: ["UNKNOWN", "NEGOTIATED"].includes(f.mode) ? "UNKNOWN" : f.mode,
        amount: ["UNKNOWN", "NEGOTIATED"].includes(f.mode)
          ? null
          : Number(f.amount),
        unit: f.unit,
      })),
      costNote: "Chi phí do chủ nhà khai báo",
      availableFrom:
        d.availability === "date"
          ? d.availableDate
          : d.availability === "now"
            ? row.submittedAt.toISOString()
            : null,
      minimumLeaseMonths: d.minLease ? Number(d.minLease) : null,
      updatedAt: row.submittedAt,
      ...(row.latitude !== undefined && row.longitude !== undefined
        ? { location: { latitude: row.latitude, longitude: row.longitude } }
        : {}),
      ...(row.distanceKm != null ? { distanceKm: Number(row.distanceKm) } : {}),
      ...(detailed
        ? {
            bedroomDescription:
              ["Căn hộ", "Căn hộ dịch vụ", "Villa", "Biệt thự"].includes(
                d.type,
              ) && d.bedrooms
                ? `${d.bedrooms} phòng ngủ`
                : d.loft === "Có"
                  ? `Gác lửng${d.loftArea ? ` ${d.loftArea} m²` : ""}`
                  : null,
            furnishingDescription: d.furnishing || null,
            description: [d.description],
            paymentTerms: null,
            foreignTenantsAllowed: null,
            houseRules: [
              d.otherRules && `Quy định khác: ${d.otherRules}`,
              d.pets &&
                `Thú cưng: ${d.pets}${d.petsNote ? ` (${d.petsNote})` : ""}`,
              d.curfew &&
                `Giờ giấc: ${d.curfew}${d.curfew === "Có quy định giờ giấc" ? ` (${d.openTime}–${d.closeTime}${d.curfewNote ? `; ${d.curfewNote}` : ""})` : ""}`,
              d.smoking && `Hút thuốc: ${d.smoking}`,
              d.noise === "Có khung giờ hạn chế"
                ? `Giờ yên tĩnh: ${d.quietStart}–${d.quietEnd}`
                : d.noise && `Tiếng ồn: ${d.noise}`,
              d.visitors && `Khách đến thăm: ${d.visitors}`,
              d.cooking && `Nấu ăn: ${d.cooking}`,
            ].filter(Boolean),
            depositReturnPolicy: d.depositPolicy || null,
            additionalAmenities: d.equipment,
            unavailableAmenities: [],
            areaImage: null,
            advertiser: {
              displayName: d.contactName,
              roleLabel: d.poster,
              maskedPhone: d.phone
                ? `${d.phone.replace(/[^\d+]/g, "").slice(0, 3)} xxx ${d.phone.replace(/\D/g, "").slice(-3)}`
                : null,
              memberSince:
                row.ownerCreatedAt?.toISOString().slice(0, 7) || null,
              activeListingsCount: row.activeListingsCount ?? null,
            },
          }
        : {}),
    };
  }
  private from(conditions: Prisma.Sql[]) {
    return Prisma.sql`FROM dwell.listing_publications p JOIN dwell.listings l ON l.id=p.listing_id JOIN dwell.users u ON u.id=l.owner_id JOIN dwell.rooms room ON room.id=l.room_id JOIN dwell.listing_revisions r ON r.id=p.revision_id WHERE p.status='ACTIVE' AND p.expires_at>now() AND l.archived_at IS NULL AND u.disabled_at IS NULL AND room.status='AVAILABLE' ${
      conditions.length
        ? Prisma.sql`AND ${Prisma.join(
            conditions.map((c) => Prisma.sql`(${c})`),
            " AND ",
          )}`
        : Prisma.empty
    }`;
  }
  async detail(id: string) {
    // Always authorize visibility against live DB state, even with a warm payload cache.
    const [visible] = await this.cache.read(`visibility:${id}`, 0, () =>
      this.db.$queryRaw<
        {
          revisionId: string;
          ownerCreatedAt: Date;
          activeListingsCount: number;
        }[]
      >(
        Prisma.sql`SELECT r.id AS "revisionId", u.created_at AS "ownerCreatedAt",
          (SELECT count(DISTINCT sibling.id)::int FROM dwell.listings sibling
           JOIN dwell.listing_publications sp ON sp.listing_id=sibling.id
           JOIN dwell.rooms sr ON sr.id=sibling.room_id
           WHERE sibling.owner_id=l.owner_id AND sibling.archived_at IS NULL
             AND sp.status='ACTIVE' AND sp.expires_at>now() AND sr.status='AVAILABLE') AS "activeListingsCount"
          ${this.from([Prisma.sql`l.id=${id}`])}`,
      ),
    );
    if (!visible) throw new NotFoundException();
    const row = await this.cache.read(
      `revision:${id}:${visible.revisionId}`,
      60000,
      async () => {
        const [snapshot] = await this.db.$queryRaw<PublicRow[]>(Prisma.sql`
        SELECT ${id}::text AS id,r.revision,r.draft,r.media,r.cover,r.latitude,r.longitude,
          r.submitted_at AS "submittedAt",
          (SELECT a.seconds FROM dwell.media_assets a WHERE a.id=(SELECT (m->>'assetId')::uuid FROM jsonb_array_elements(r.media) m WHERE m->>'slot'='video' LIMIT 1)) AS "videoSeconds"
        FROM dwell.listing_revisions r WHERE r.id=${visible.revisionId}::uuid`);
        if (!snapshot) throw new NotFoundException();
        return snapshot;
      },
    );
    const detailedRecord = this.record({
      ...row,
      ownerCreatedAt: visible.ownerCreatedAt,
      activeListingsCount: visible.activeListingsCount,
    });
    return detailedRecord;
  }
  private conditions(q: PublicQueryDto) {
    const conditions: Prisma.Sql[] = [];
    if (q.q) {
      const raw = q.q.trim().replace(/^#/, "");
      if (raw) {
        const escaped = raw.replace(/[\\%_]/g, "\\$&");
        const pattern = `%${escaped}%`;
        const codePattern = /^\d+$/.test(raw) ? `LST%${escaped}` : pattern;
        conditions.push(
          Prisma.sql`(l.id ILIKE ${pattern} OR l.id ILIKE ${codePattern} OR r.draft->>'title' ILIKE ${pattern} OR r.draft->>'address' ILIKE ${pattern} OR r.draft->>'ward' ILIKE ${pattern} OR r.draft->>'district' ILIKE ${pattern})`,
        );
      }
    }
    if (q.province) {
      const trimmed = q.province.trim();
      const core = trimmed.replace(/^(thành phố|tỉnh|tp\.?)\s+/i, "").trim();
      const variants = [
        trimmed,
        core,
        `Thành phố ${core}`,
        `Tỉnh ${core}`,
        `TP. ${core}`,
        `TP ${core}`,
      ];
      if (
        core.toLowerCase().includes("hồ chí minh") ||
        core.toLowerCase().includes("ho chi minh")
      ) {
        variants.push(
          "TP.HCM",
          "TPHCM",
          "TP. Hồ Chí Minh",
          "Thành phố Hồ Chí Minh",
          "Hồ Chí Minh",
        );
      }
      if (
        core.toLowerCase().includes("hà nội") ||
        core.toLowerCase().includes("ha noi")
      ) {
        variants.push("Hà Nội", "TP. Hà Nội", "Thành phố Hà Nội");
      }
      if (
        core.toLowerCase().includes("đà nẵng") ||
        core.toLowerCase().includes("da nang")
      ) {
        variants.push("Đà Nẵng", "TP. Đà Nẵng", "Thành phố Đà Nẵng");
      }
      conditions.push(
        Prisma.sql`(r.draft->>'province' IN (${Prisma.join(variants)}) OR r.draft->>'province' ILIKE ${"%" + core + "%"})`,
      );
    }
    if (q.ward) {
      const trimmed = q.ward.trim();
      const core = trimmed
        .replace(/^(phường|xã|thị trấn|quận|huyện|tp\.?)\s+/i, "")
        .trim();
      const variants = [
        trimmed,
        core,
        `Phường ${core}`,
        `Xã ${core}`,
        `Thị trấn ${core}`,
        `Quận ${core}`,
        `TP. ${core}`,
      ];
      conditions.push(
        Prisma.sql`(r.draft->>'ward' IN (${Prisma.join(variants)}) OR r.draft->>'ward' ILIKE ${"%" + core + "%"} OR r.draft->>'district' IN (${Prisma.join(variants)}) OR r.draft->>'district' ILIKE ${"%" + core + "%"})`,
      );
    }
    if (q.district) {
      conditions.push(
        Prisma.sql`(r.draft->>'province'=${q.district} OR r.draft->>'district'=${q.district} OR r.draft->>'ward'=${q.district})`,
      );
    }
    if (q.types) {
      const typesList = q.types
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      if (typesList.length > 0) {
        conditions.push(
          Prisma.sql`r.draft->>'type' IN (${Prisma.join(typesList)})`,
        );
      }
    } else {
      if (q.typeLabel)
        conditions.push(Prisma.sql`r.draft->>'type'=${q.typeLabel}`);
      if (q.propertyType)
        conditions.push(
          Prisma.sql`(CASE r.draft->>'type' WHEN 'Phòng trọ' THEN 'BOARDING_HOUSE' WHEN 'Studio' THEN 'MINI_APARTMENT' WHEN 'Mặt bằng' THEN 'COMMERCIAL_SPACE' WHEN 'Villa' THEN 'VILLA' WHEN 'Biệt thự' THEN 'MANSION' ELSE 'APARTMENT' END)=${q.propertyType}`,
        );
    }
    for (const [field, min, max] of [
      [
        Prisma.sql`(CASE WHEN r.draft->>'rent' ~ '^[0-9]+$' THEN (r.draft->>'rent')::numeric ELSE NULL END)`,
        q.minPrice,
        q.maxPrice,
      ],
      [Prisma.sql`(r.draft->>'area')::numeric`, q.minArea, q.maxArea],
    ] as const) {
      if (min !== undefined) conditions.push(Prisma.sql`${field}>=${min}`);
      if (max !== undefined) conditions.push(Prisma.sql`${field}<=${max}`);
    }
    if (q.amenities) {
      const AMENITY_SYNONYMS: Record<string, string[]> = {
        air_conditioner: ["Máy lạnh", "Điều hòa", "air_conditioner"],
        wifi: ["Wifi/Internet", "Internet", "Wifi", "wifi"],
        washing_machine: ["Máy giặt", "washing_machine"],
        private_kitchen: ["Bếp nấu", "Bếp riêng", "Bếp", "private_kitchen"],
        parking: [
          "Chỗ để xe máy",
          "Chỗ để xe",
          "Gửi xe",
          "Bãi đỗ xe",
          "parking",
        ],
        elevator: ["Thang máy", "elevator"],
      };
      const amenityList = Array.isArray(q.amenities)
        ? q.amenities
        : typeof q.amenities === "string"
          ? q.amenities.split(",")
          : [];
      for (const item of amenityList) {
        const trimmed = String(item).trim();
        if (!trimmed) continue;
        const synonyms = AMENITY_SYNONYMS[trimmed] || [trimmed];
        conditions.push(
          Prisma.sql`(
            (COALESCE(r.draft->'amenities', '[]'::jsonb) || COALESCE(r.draft->'equipment', '[]'::jsonb)) ?| array[${Prisma.join(synonyms)}]
            ${trimmed === "private_kitchen" ? Prisma.sql`OR r.draft->>'kitchen' = 'Riêng'` : Prisma.empty}
          )`,
        );
      }
    }
    if (q.furnishing) {
      const furnishingMap: Record<string, string> = {
        none: "Không nội thất",
        basic: "Nội thất cơ bản",
        full: "Đầy đủ nội thất",
      };
      const label =
        furnishingMap[q.furnishing] ||
        (q.furnishing === "full" ? "Đầy đủ nội thất" : "Nội thất cơ bản");
      conditions.push(Prisma.sql`r.draft->>'furnishing'=${label}`);
    }
    if (q.bedrooms) {
      conditions.push(Prisma.sql`r.draft->>'type' <> 'Mặt bằng'`);
      const bedroomExpr = Prisma.sql`COALESCE(NULLIF(regexp_replace(COALESCE(r.draft->>'bedrooms', ''), '[^0-9]', '', 'g'), '')::int, 1)`;
      conditions.push(
        q.bedrooms >= 3
          ? Prisma.sql`${bedroomExpr} >= ${q.bedrooms}`
          : Prisma.sql`${bedroomExpr} = ${q.bedrooms}`,
      );
    }
    if (q.availableBy)
      conditions.push(
        Prisma.sql`(r.draft->>'availability'='now' OR (r.draft->>'availability'='date' AND r.draft->>'availableDate'<=${q.availableBy}))`,
      );
    const geo = [q.latitude, q.longitude, q.radiusKm].filter(
      (v) => v !== undefined,
    ).length;
    if (geo && geo !== 3)
      throw new BadRequestException("Cần đủ latitude, longitude và radiusKm.");
    if (geo === 3)
      conditions.push(
        Prisma.sql`ST_DWithin(ST_SetSRID(ST_MakePoint(r.longitude,r.latitude),4326)::geography,ST_SetSRID(ST_MakePoint(${q.longitude!},${q.latitude!}),4326)::geography,${q.radiusKm! * 1000})`,
      );
    return conditions;
  }
  list(q: PublicQueryDto) {
    return this.cache.read(`list:${JSON.stringify(q)}`, 0, () =>
      this.loadList(q),
    );
  }
  async summariesByIds(ids: string[]) {
    if (!ids.length) return [];
    const rows = await this.db.$queryRaw<
      (Omit<PublicRow, "submittedAt"> & { submittedAt: string })[]
    >(Prisma.sql`WITH eligible AS (
      SELECT DISTINCT ON (l.id) l.id, r.id AS revision_id
      ${this.from([Prisma.sql`l.id IN (${Prisma.join(ids)})`])}
      ORDER BY l.id, p.starts_at DESC
    )
    SELECT eligible.id,r.revision,r.submitted_at AS "submittedAt",r.cover,r.latitude,r.longitude,
      (SELECT a.thumbnail_key FROM dwell.media_assets a WHERE a.id=(SELECT (m->>'assetId')::uuid FROM jsonb_array_elements(r.media) m WHERE m->>'slot'='photo-' || r.cover LIMIT 1)) AS "thumbnailKey",
      (SELECT jsonb_agg(m) FROM jsonb_array_elements(r.media) m WHERE m->>'slot'='photo-' || r.cover) AS media,
      jsonb_build_object(
        'title',r.draft->'title','area',r.draft->'area','rent',r.draft->'rent',
        'deposit',r.draft->'deposit','maxTenants',r.draft->'maxTenants','amenities',r.draft->'amenities','equipment',r.draft->'equipment',
        'type',r.draft->'type','province',r.draft->'province','district',r.draft->'district','ward',r.draft->'ward',
        'fees',r.draft->'fees','availability',r.draft->'availability','availableDate',r.draft->'availableDate','minLease',r.draft->'minLease'
      ) AS draft
    FROM eligible JOIN dwell.listing_revisions r ON r.id=eligible.revision_id`);
    return rows.map((row) =>
      this.record({ ...row, submittedAt: new Date(row.submittedAt) }, false),
    );
  }
  private async loadList(q: PublicQueryDto) {
    const conditions = this.conditions(q);
    const distance =
      q.latitude !== undefined && q.longitude !== undefined
        ? Prisma.sql`ST_Distance(ST_SetSRID(ST_MakePoint(r.longitude,r.latitude),4326)::geography,ST_SetSRID(ST_MakePoint(${q.longitude},${q.latitude}),4326)::geography) / 1000.0`
        : Prisma.sql`NULL::double precision`;
    const sortKey =
      q.sort === "distance" && q.latitude !== undefined
        ? distance
        : q.sort === "price-asc" || q.sort === "price-desc"
          ? Prisma.sql`(CASE WHEN r.draft->>'rent' ~ '^[0-9]+$' THEN (r.draft->>'rent')::numeric ELSE NULL END)`
          : q.sort === "area-desc"
            ? Prisma.sql`(r.draft->>'area')::numeric`
            : Prisma.sql`p.starts_at`;
    const direction =
      q.sort === "price-asc" || q.sort === "distance"
        ? Prisma.sql`ASC`
        : Prisma.sql`DESC`;
    const from = this.from(conditions);
    // Materialize only IDs and sort keys, rather than full drafts for every match.
    // Count and page share one statement/snapshot and one database round trip.
    const [result] = await this.db.$queryRaw<
      {
        total: number;
        rows: (Omit<PublicRow, "submittedAt"> & { submittedAt: string })[];
      }[]
    >(Prisma.sql`WITH eligible AS MATERIALIZED (
      SELECT l.id, r.id AS revision_id, ${sortKey} AS sort_key
      ${from}
    ), page AS (
      SELECT * FROM eligible ORDER BY sort_key ${direction} NULLS LAST, id
      LIMIT ${q.limit} OFFSET ${(q.page - 1) * q.limit}
    ) SELECT (SELECT count(*)::int FROM eligible) AS total,
      COALESCE((SELECT jsonb_agg(jsonb_build_object(
        'id',page.id,'revision',r.revision,'submittedAt',r.submitted_at,'cover',r.cover,
        'latitude',r.latitude,'longitude',r.longitude,'distanceKm',${distance},
        'thumbnailKey',(SELECT a.thumbnail_key FROM dwell.media_assets a WHERE a.id=(SELECT (m->>'assetId')::uuid FROM jsonb_array_elements(r.media) m WHERE m->>'slot'='photo-' || r.cover LIMIT 1)),
        'media',(SELECT jsonb_agg(m) FROM jsonb_array_elements(r.media) m WHERE m->>'slot'='photo-' || r.cover),
        'draft',jsonb_build_object(
          'title',r.draft->'title','area',r.draft->'area','rent',r.draft->'rent',
          'deposit',r.draft->'deposit','maxTenants',r.draft->'maxTenants','amenities',r.draft->'amenities','equipment',r.draft->'equipment',
          'type',r.draft->'type','province',r.draft->'province','district',r.draft->'district','ward',r.draft->'ward','address',r.draft->'address',
          'fees',r.draft->'fees','availability',r.draft->'availability','availableDate',r.draft->'availableDate','minLease',r.draft->'minLease'
        )
      ) ORDER BY page.sort_key ${direction} NULLS LAST,page.id)
      FROM page JOIN dwell.listing_revisions r ON r.id=page.revision_id),'[]'::jsonb) AS rows`);
    return new PaginatedResult(
      result.rows.map((row) => {
        const detail = this.record(
          { ...row, submittedAt: new Date(row.submittedAt) },
          false,
        );
        return {
          id: detail.id,
          title: detail.title,
          areaSqm: detail.areaSqm,
          basePriceMonthly: detail.basePriceMonthly,
          priceLabel: detail.priceLabel,
          depositAmount: detail.depositAmount,
          maxTenants: detail.maxTenants,
          amenities: detail.amenities,
          property: detail.property,
          typeLabel: detail.typeLabel,
          image: detail.image,
          fees: detail.fees,
          costNote: detail.costNote,
          availableFrom: detail.availableFrom,
          minimumLeaseMonths: detail.minimumLeaseMonths,
          updatedAt: detail.updatedAt,
          location: detail.location,
          distanceKm: detail.distanceKm,
        };
      }),
      {
        page: q.page,
        limit: q.limit,
        total: result.total,
        totalPages: Math.ceil(result.total / q.limit),
      },
    );
  }
  areas() {
    return this.cache.read("areas", 15000, async () => {
      const rows = await this.db.$queryRaw<
        { district: string; province: string; listingCount: number }[]
      >(
        Prisma.sql`SELECT COALESCE(NULLIF(btrim(r.draft->>'district'),''),NULLIF(btrim(r.draft->>'ward'),''),btrim(r.draft->>'province')) AS district,btrim(r.draft->>'province') AS province,count(*)::int AS "listingCount" ${this.from([])} GROUP BY COALESCE(NULLIF(btrim(r.draft->>'district'),''),NULLIF(btrim(r.draft->>'ward'),''),btrim(r.draft->>'province')),btrim(r.draft->>'province') ORDER BY count(*) DESC`,
      );
      const normalize = (value: string) =>
        (value || "")
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .replace(/đ/g, "d")
          .replace(/^(thanh pho|tinh|tp\.?|quan|huyen)\s*/i, "")
          .replace(/[^a-z0-9]/g, "");
      const merged = new Map<
        string,
        { district: string; province: string; listingCount: number }
      >();
      for (const row of rows) {
        if (!row.district || !row.province) continue;
        const trimmedDistrict = row.district.trim();
        const isNumberedDistrict = /^quận\s+\d+$/i.test(trimmedDistrict);
        const districtKey = isNumberedDistrict
          ? trimmedDistrict.toLowerCase().replace(/\s+/g, " ")
          : `${/^(phường|xã|thị trấn)\b/i.test(trimmedDistrict) ? "ward:" : "area:"}${normalize(trimmedDistrict)}`;
        const provinceKey = normalize(row.province);
        const key = `${provinceKey}::${districtKey}`;
        const existing = merged.get(key);
        if (existing) {
          existing.listingCount += Number(row.listingCount) || 0;
        } else {
          merged.set(key, {
            district: trimmedDistrict,
            province: row.province.trim(),
            listingCount: Number(row.listingCount) || 0,
          });
        }
      }
      return [...merged.values()].sort(
        (a, b) =>
          b.listingCount - a.listingCount ||
          a.district.localeCompare(b.district, "vi"),
      );
    });
  }
  facets(q: PublicQueryDto) {
    return this.cache.read(`facets:${JSON.stringify(q)}`, 0, () =>
      this.loadFacets(q),
    );
  }
  private async loadFacets(q: PublicQueryDto) {
    const rows = await this.db.$queryRaw<{ label: string; count: number }[]>(
      Prisma.sql`SELECT r.draft->>'type' AS label,count(*)::int AS count ${this.from(this.conditions({ ...q, types: undefined, typeLabel: undefined, propertyType: undefined }))} GROUP BY r.draft->>'type'`,
    );
    return Object.fromEntries(rows.map((r) => [r.label, r.count]));
  }
}
