import {
  BadRequestException,
  Injectable,
  type PipeTransform,
} from "@nestjs/common";

export const LISTING_ID_PREFIX = "LST";

export const FORMATTED_LISTING_ID_REGEX = /^LST\d{3,}$/i;

export const LISTING_ID_REGEX =
  /^(?:LST\d{3,}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

export function isValidListingId(value: unknown): value is string {
  return typeof value === "string" && LISTING_ID_REGEX.test(value);
}

@Injectable()
export class ParseListingIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!isValidListingId(value)) {
      throw new BadRequestException(
        "Validation failed (listing id is expected)",
      );
    }
    return value;
  }
}

interface ListingIdLookupClient {
  $executeRaw?: (
    query: TemplateStringsArray,
    ...values: unknown[]
  ) => Promise<unknown>;
  listing?: {
    findMany?: (args: {
      where: { id: { startsWith: string } };
      select: { id: true };
    }) => Promise<{ id: string }[]>;
  };
}

export async function generateNextListingId(
  client: ListingIdLookupClient,
): Promise<string> {
  if (typeof client.$executeRaw === "function") {
    try {
      await client.$executeRaw`SELECT pg_advisory_xact_lock(437705941)`;
    } catch {
      // Ignore if called against a mock client without raw lock support.
    }
  }
  const rows =
    typeof client.listing?.findMany === "function"
      ? await client.listing.findMany({
          where: { id: { startsWith: LISTING_ID_PREFIX } },
          select: { id: true },
        })
      : [];
  let max = 0;
  for (const row of rows) {
    const suffix = row.id.slice(LISTING_ID_PREFIX.length);
    if (/^\d+$/.test(suffix)) {
      const value = Number.parseInt(suffix, 10);
      if (value > max) max = value;
    }
  }
  return `${LISTING_ID_PREFIX}${String(max + 1).padStart(3, "0")}`;
}
