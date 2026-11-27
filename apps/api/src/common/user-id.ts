export const ROLE_ID_PREFIX: Record<string, string> = {
  LANDLORD: "LOR",
  TENANT: "TEN",
  COLLABORATOR: "CTV",
  ADMIN: "EMP",
};

export const FORMATTED_USER_ID_REGEX = /^(?:LOR|TEN|CTV|EMP)\d{3,}$/i;

export const USER_ID_REGEX =
  /^(?:(?:LOR|TEN|CTV|EMP)\d{3,}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

export function rolePrefix(roleCode: string): string {
  return ROLE_ID_PREFIX[roleCode] ?? "TEN";
}

export function isValidUserId(value: unknown): value is string {
  return typeof value === "string" && USER_ID_REGEX.test(value);
}

interface UserIdLookupClient {
  $executeRaw?: (
    query: TemplateStringsArray,
    ...values: unknown[]
  ) => Promise<unknown>;
  user?: {
    findMany?: (args: {
      where: { id: { startsWith: string } };
      select: { id: true };
    }) => Promise<{ id: string }[]>;
  };
}

export async function generateNextUserId(
  client: UserIdLookupClient,
  roleCode: string,
): Promise<string> {
  const prefix = rolePrefix(roleCode);
  if (typeof client.$executeRaw === "function") {
    try {
      await client.$executeRaw`SELECT pg_advisory_xact_lock(437705940)`;
    } catch {
      // Ignore if called against a mock client without raw lock support.
    }
  }
  const rows =
    typeof client.user?.findMany === "function"
      ? await client.user.findMany({
          where: { id: { startsWith: prefix } },
          select: { id: true },
        })
      : [];
  let max = 0;
  for (const row of rows) {
    const suffix = row.id.slice(prefix.length);
    if (/^\d+$/.test(suffix)) {
      const value = Number.parseInt(suffix, 10);
      if (value > max) max = value;
    }
  }
  return `${prefix}${String(max + 1).padStart(3, "0")}`;
}
