import { Prisma } from "../../generated/prisma/client.js";
import type { ModerationQueryDto } from "./listings.dto.js";

/** One snapshot for counts and page; only fetch full snapshots for the requested page. */
export function moderationQuery(page: ModerationQueryDto) {
  const search = (page.q?.trim() || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase();
  const conditions: Prisma.Sql[] = [
    Prisma.sql`v.status IN ('pending','approved','changes_requested','rejected')`,
  ];
  if (search)
    conditions.push(
      Prisma.sql`strpos(translate(regexp_replace(normalize(lower(l.id::text || ' ' || (r.draft->>'title') || ' ' || u.full_name), NFD), ${"[\u0300-\u036f]"}, '', 'g'), 'đ', 'd'), ${search}) > 0`,
    );
  if (page.period && page.period !== "all")
    conditions.push(
      Prisma.sql`v.submitted_at >= ${new Date(Date.now() - Number(page.period) * 86400000)}`,
    );
  const price = page.sort === "price";
  const order =
    page.sort === "newest"
      ? Prisma.sql`v.submitted_at DESC`
      : price
        ? Prisma.sql`v.price ASC`
        : Prisma.sql`(v.status='pending') DESC, v.submitted_at ASC`;
  return Prisma.sql`WITH latest AS MATERIALIZED (
    SELECT DISTINCT ON (listing_id) id, listing_id, status, submitted_at
    FROM dwell.listing_revisions ORDER BY listing_id DESC, revision DESC
  ), filtered AS MATERIALIZED (
    SELECT v.* ${price ? Prisma.sql`, (r.draft->>'rent')::numeric AS price` : Prisma.empty}
    FROM latest v JOIN dwell.listings l ON l.id=v.listing_id AND l.archived_at IS NULL
    ${search || price ? Prisma.sql`JOIN dwell.listing_revisions r ON r.id=v.id` : Prisma.empty}
    ${search ? Prisma.sql`JOIN dwell.users u ON u.id=l.owner_id` : Prisma.empty}
    ${conditions.length ? Prisma.sql`WHERE ${Prisma.join(conditions, " AND ")}` : Prisma.empty}
  ), counts AS (
    SELECT status, count(*)::int AS count FROM filtered GROUP BY status
  ), page AS (
    SELECT v.* FROM filtered v
    ${page.status && page.status !== "all" ? Prisma.sql`WHERE v.status=${page.status}` : Prisma.empty}
    ORDER BY ${order}, v.listing_id ASC LIMIT ${page.limit} OFFSET ${(page.page - 1) * page.limit}
  ) SELECT
    COALESCE((SELECT jsonb_object_agg(status, count) FROM counts),'{}'::jsonb) AS counts,
    COALESCE((SELECT jsonb_agg(jsonb_build_object(
      'id', l.id, 'ownerId', l.owner_id, 'revision',r.revision,
      'submittedAt',r.submitted_at, 'status',r.status, 'draft',r.draft,
      'media',r.media, 'cover',r.cover,'checks',r.checks,'reason',r.reason,
      'owner',jsonb_build_object('id',u.id,'fullName',u.full_name,'email',u.email,'phone',u.phone)
    ) ORDER BY ${order}, v.listing_id ASC)
    FROM page v JOIN dwell.listing_revisions r ON r.id=v.id
      JOIN dwell.listings l ON l.id=v.listing_id JOIN dwell.users u ON u.id=l.owner_id), '[]'::jsonb) AS rows`;
}
