import { Prisma } from "../../generated/prisma/client.js";
import type { PageDto } from "./listings.dto.js";

export function ownerListQuery(ownerId: string, page: PageDto) {
  const stateCond =
    !page.state || page.state === "all"
      ? null
      : page.state === "pending"
        ? Prisma.sql`moderation_status IN ('pending','processing','uploading')`
        : Prisma.sql`state=${page.state}`;
  const rawQ = page.q?.trim().replace(/^#/, "") || "";
  const escapedQ = rawQ.replace(/[\\%_]/g, "\\$&");
  const patternQ = `%${escapedQ}%`;
  const codePatternQ = /^\d+$/.test(rawQ) ? `LST%${escapedQ}` : patternQ;
  const searchCond = rawQ
    ? Prisma.sql`(id ILIKE ${patternQ} OR id ILIKE ${codePatternQ} OR title ILIKE ${patternQ} OR address ILIKE ${patternQ})`
    : null;
  const filterParts = [stateCond, searchCond].filter(
    (c): c is Prisma.Sql => c !== null,
  );
  const filter = filterParts.length
    ? Prisma.sql`WHERE ${Prisma.join(filterParts, " AND ")}`
    : Prisma.empty;
  return Prisma.sql`WITH owned AS MATERIALIZED (
    SELECT l.id,l.updated_at,l.draft->>'title' AS title,l.draft->>'address' AS address,revision.value AS revision,publication.value AS publication,
      revision.status AS moderation_status,
      CASE WHEN publication.expires_at IS NOT NULL THEN
        CASE WHEN publication.expires_at<=now() THEN 'expired'
          WHEN publication.status='PAUSED' THEN 'hidden' ELSE 'published' END
        WHEN revision.status IN ('pending','processing','uploading','approved') THEN revision.status ELSE 'draft' END AS state
    FROM dwell.listings l
    LEFT JOIN LATERAL (
      SELECT r.status,json_build_object('id',r.id,'status',r.status,'reason',r.reason) AS value
      FROM dwell.listing_revisions r WHERE r.listing_id=l.id ORDER BY r.revision DESC LIMIT 1
    ) revision ON true
    LEFT JOIN LATERAL (
      SELECT v.status,v.expires_at,json_build_object('revisionId',v.revision_id,'status',v.status,'expiresAt',v.expires_at) AS value
      FROM dwell.listing_publications v WHERE v.listing_id=l.id AND v.status IN ('ACTIVE','PAUSED')
    ) publication ON true
    WHERE l.owner_id=${ownerId} AND l.archived_at IS NULL
  ), filtered AS (SELECT * FROM owned ${filter}), page AS (
    SELECT * FROM filtered ORDER BY updated_at DESC,id DESC
    LIMIT ${page.limit} OFFSET ${(page.page - 1) * page.limit}
  ) SELECT (SELECT count(*)::int FROM filtered) AS total,
    (SELECT json_build_object('all',count(*)::int,
      'draft',count(*) FILTER (WHERE state='draft')::int,
      'pending',count(*) FILTER (WHERE moderation_status IN ('pending','processing','uploading'))::int,
      'approved',count(*) FILTER (WHERE state='approved')::int,
      'published',count(*) FILTER (WHERE state='published')::int,
      'hidden',count(*) FILTER (WHERE state='hidden')::int,
      'expired',count(*) FILTER (WHERE state='expired')::int) FROM owned) AS counts,
    COALESCE((SELECT json_agg(json_build_object(
      'id',l.id,'ownerId',l.owner_id,'version',l.version,'draft',l.draft,
      'media',l.media,'cover',l.cover,'updatedAt',l.updated_at,
      'revision',p.revision,'publication',p.publication
    ) ORDER BY p.updated_at DESC,p.id DESC)
    FROM page p JOIN dwell.listings l ON l.id=p.id),'[]'::json) AS rows`;
}
