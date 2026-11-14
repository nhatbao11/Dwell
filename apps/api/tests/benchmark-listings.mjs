import { PrismaService } from "../dist/database/prisma.service.js";
import { Prisma } from "../dist/generated/prisma/client.js";
import { ListingsService } from "../dist/modules/listings/listings.service.js";
import { PublicListingsService } from "../dist/modules/listings/public-listings.service.js";
// This fixture writes synthetic records. Never accept the application's DATABASE_URL.
const benchmarkUrl = process.env.TEST_DATABASE_URL;
let target;
try {
  target = new URL(benchmarkUrl || "");
} catch {
  /* Report a generic error without echoing credentials. */
}
if (
  !target ||
  !["postgres:", "postgresql:"].includes(target.protocol) ||
  !["127.0.0.1", "localhost", "[::1]"].includes(target.hostname)
) {
  throw new Error(
    "Benchmark requires TEST_DATABASE_URL pointing to a disposable local PostGIS database.",
  );
}
process.env.DATABASE_URL = benchmarkUrl;
const db = new PrismaService();
const owner = "a0000000-0000-4000-8000-000000000001";
try {
  if (process.argv.includes("--seed")) {
    const draft = {
      title: "Phòng trọ - Kiểm tra hiệu năng - Bến Thành",
      type: "Phòng trọ",
      area: "25",
      rent: "3000000",
      deposit: "3000000",
      maxTenants: "2",
      amenities: ["Wifi"],
      equipment: [],
      province: "Hồ Chí Minh",
      district: "Thủ Đức",
      ward: "Linh Trung",
      fees: [],
      availability: "now",
      minLease: "6",
      description:
        "Nội dung mô tả phòng trọ để kiểm tra dung lượng truyền tải. ".repeat(
          100,
        ),
      contactName: "Owner",
      otherRules: "",
      pets: "",
      curfew: "",
    };
    await db.$transaction(async (tx) => {
      await tx.$executeRaw`INSERT INTO dwell.users(id,full_name,email,phone,password_hash,updated_at) VALUES(${owner}::uuid,'Perf Owner','perf@example.test','0912345678','test',now())`;
      await tx.$executeRaw`INSERT INTO dwell.user_roles(user_id,role_code) VALUES(${owner}::uuid,'LANDLORD')`;
    });
    await db.$executeRaw`INSERT INTO dwell.properties(id,landlord_id,address,ward,district,province,latitude,longitude) SELECT md5('property'||i)::uuid,${owner}::uuid,'Address','Ward','District','Province',10.8+i*0.00001,106.7 FROM generate_series(1,3000)i`;
    await db.$executeRaw`INSERT INTO dwell.rooms(id,property_id,room_number,area_sqm,base_price_monthly,max_tenants) SELECT md5('room'||i)::uuid,md5('property'||i)::uuid,'1',25,3000000,2 FROM generate_series(1,3000)i`;
    const media = Array.from({ length: 10 }, (_, i) => ({
      assetId: `b0000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
      slot: i === 9 ? "video" : i < 5 ? `photo-${i}` : `extra-${i}`,
    }));
    await db.$executeRaw`INSERT INTO dwell.listings(id,owner_id,room_id,draft,media,updated_at) SELECT md5('listing'||i)::uuid,${owner}::uuid,md5('room'||i)::uuid,${JSON.stringify(draft)}::jsonb,${JSON.stringify(media)}::jsonb,now() FROM generate_series(1,3000)i`;
    await db.$executeRaw`INSERT INTO dwell.listing_revisions(id,listing_id,revision,draft,media,cover,latitude,longitude,status,submitted_at) SELECT md5('revision'||i||'-'||j)::uuid,md5('listing'||i)::uuid,j,${JSON.stringify(draft)}::jsonb || jsonb_build_object('rent',(1000000+i*1000)::text),${JSON.stringify(media)}::jsonb,0,10.8+i*0.00001,106.7,CASE WHEN j=12 AND i%10=0 THEN 'pending' ELSE 'approved' END,now()-(i||' minutes')::interval FROM generate_series(1,3000)i CROSS JOIN generate_series(1,12)j`;
    await db.$executeRaw`INSERT INTO dwell.listing_publications(id,listing_id,revision_id,expires_at) SELECT md5('publication'||i)::uuid,md5('listing'||i)::uuid,md5('revision'||i||'-11')::uuid,now()+interval '20 days' FROM generate_series(1,3000)i`;
    for (const [i, m] of media.entries())
      await db.mediaAsset.create({
        data: {
          id: m.assetId,
          ownerId: owner,
          name: "test",
          kind: i === 9 ? "VIDEO" : "IMAGE",
          status: "READY",
          mime: i === 9 ? "video/mp4" : "image/webp",
          size: 1000,
          stagingKey: `staging/${i}`,
          mediaKey: `media/${i}.${i === 9 ? "mp4" : "webp"}`,
          expiresAt: new Date(Date.now() + 86400000),
        },
      });
    for (const table of [
      "listings",
      "listing_revisions",
      "listing_publications",
      "properties",
      "rooms",
      "users",
      "media_assets",
    ])
      await db.$executeRawUnsafe(`ANALYZE dwell.${table}`);
  }
  if (
    (await db.listing.count()) !== 3000 ||
    (await db.listingRevision.count()) !== 36000
  ) {
    throw new Error("Benchmark fixture is missing or mixed with other data.");
  }
  let queries = [];
  const measured = new Proxy(db, {
    get(target, key) {
      if (key === "$queryRaw")
        return (...args) => {
          queries.push(args[0]);
          return target.$queryRaw(...args);
        };
      if (key === "$transaction") return target.$transaction.bind(target);
      return Reflect.get(target, key);
    },
  });
  const storage = { publicUrl: (k) => `https://media.example.test/${k}` };
  const owners = new ListingsService(
    measured,
    { describe: async (a) => a },
    {},
  );
  const pub = new PublicListingsService(measured, storage);
  const results = {
    dataset: {
      listings: 3000,
      revisions: 36000,
      descriptionCharacters: 6000,
      samples: 7,
    },
    reads: {},
  };
  for (const [name, read] of [
    ["moderation", () => owners.queue({ page: 1, limit: 20 })],
    [
      "moderation_search",
      () =>
        owners.queue({ page: 1, limit: 20, q: "kiem tra", status: "pending" }),
    ],
    ["public_newest", () => pub.list({ page: 1, limit: 12 })],
    [
      "public_price",
      () =>
        pub.list({ page: 1, limit: 12, sort: "price-asc", minPrice: 3800000 }),
    ],
    [
      "public_geo",
      () =>
        pub.list({
          page: 1,
          limit: 12,
          latitude: 10.8,
          longitude: 106.7,
          radiusKm: 1,
        }),
    ],
    [
      "public_geo_selective",
      () =>
        pub.list({
          page: 1,
          limit: 12,
          latitude: 10.8,
          longitude: 106.7,
          radiusKm: 0.1,
        }),
    ],
    ["owner", () => owners.list(owner, { page: 1, limit: 20 })],
  ]) {
    await read();
    let times = [],
      value;
    for (let i = 0; i < 7; i++) {
      queries = [];
      const start = performance.now();
      value = await read();
      times.push(performance.now() - start);
    }
    const plans = [];
    for (const q of queries) {
      const [explain] = await db.$queryRaw(
        Prisma.sql`EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${q}`,
      );
      const p = explain["QUERY PLAN"][0];
      const indexes = [];
      function walk(node) {
        if (node["Index Name"]) indexes.push(node["Index Name"]);
        for (const child of node.Plans || []) walk(child);
      }
      walk(p.Plan);
      plans.push({
        executionMs: p["Execution Time"],
        sharedHits: p.Plan["Shared Hit Blocks"],
        sharedReads: p.Plan["Shared Read Blocks"],
        indexes,
      });
    }
    times.sort((a, b) => a - b);
    results.reads[name] = {
      medianMs: Number(times[3].toFixed(2)),
      rawStatements: queries.length,
      rows: value.data.length,
      total: value.meta.total,
      plans,
    };
  }
  if (process.argv.includes("--load")) {
    const { Test } = await import("@nestjs/testing");
    const { PublicListingsController } =
      await import("../dist/modules/listings/listings.controller.js");
    const { ResponseInterceptor } =
      await import("../dist/common/interceptors/response.interceptor.js");
    const { configureApp } = await import("../dist/configure-app.js");
    const { readEnvironment } = await import("../dist/config/environment.js");
    const module = await Test.createTestingModule({
      controllers: [PublicListingsController],
      providers: [{ provide: PublicListingsService, useValue: pub }],
    }).compile();
    const app = module.createNestApplication({ logger: false });
    configureApp(app, readEnvironment({}));
    app.useGlobalInterceptors(new ResponseInterceptor());
    await app.listen(0, "127.0.0.1");
    try {
      const base = `${await app.getUrl()}/api/v1/rentals`;
      // Legacy synthetic fixture IDs are md5 UUIDs; choose a valid RFC variant for ParseUUIDPipe.
      const [validListing] =
        await db.$queryRaw`SELECT id FROM dwell.listings WHERE id::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab]' LIMIT 1`;
      if (!validListing) throw new Error("No valid HTTP fixture UUID");
      const listing = validListing.id;
      const paths = ["", "?sort=price-asc", `/${listing}`, "/areas", "/facets"];
      results.httpLoad = [];
      for (const concurrency of [20, 50, 100]) {
        let cursor = 0,
          errors = 0;
        const errorStatuses = {};
        const samples = [],
          count = 500;
        queries = [];
        const start = performance.now();
        await Promise.all(
          Array.from({ length: concurrency }, async () => {
            while (cursor < count) {
              const i = cursor++,
                started = performance.now();
              try {
                const response = await fetch(
                  `${base}${paths[i % paths.length]}`,
                  { signal: AbortSignal.timeout(15000) },
                );
                const body = await response.json();
                if (!response.ok || !body.success) {
                  errors++;
                  errorStatuses[response.status] =
                    (errorStatuses[response.status] || 0) + 1;
                }
              } catch {
                errors++;
              }
              samples.push(performance.now() - started);
            }
          }),
        );
        samples.sort((a, b) => a - b);
        const elapsed = performance.now() - start;
        results.httpLoad.push({
          concurrency,
          requests: count,
          errors,
          errorStatuses,
          requestsPerSecond: Math.round((count / elapsed) * 1000),
          p50Ms: +samples[Math.floor(samples.length * 0.5)].toFixed(2),
          p95Ms: +samples[Math.floor(samples.length * 0.95)].toFixed(2),
          databaseQueries: queries.length,
        });
      }
    } finally {
      await app.close();
    }
  }
  console.log(JSON.stringify(results));
} catch {
  console.error(
    "Benchmark failed. Use a fresh migrated local database and --seed once; never share it with integration tests. No records or connection details were printed.",
  );
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
