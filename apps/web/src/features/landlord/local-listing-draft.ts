import type { ListingDraft } from '@dwell/types';

export interface LocalListingDraft {
  draft: ListingDraft;
  cover: number;
  serverId: string | null;
  serverVersion: number;
  hasLocalFiles: boolean;
}
type DraftStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** Store text only. File/blob URLs cannot survive a reload and media must not fill localStorage. */
export function saveLocalListingDraft(
  storage: DraftStorage,
  key: string,
  value: LocalListingDraft,
) {
  storage.setItem(
    key,
    JSON.stringify({
      draft: value.draft,
      cover: value.cover,
      serverId: value.serverId,
      serverVersion: value.serverVersion,
      hasLocalFiles: value.hasLocalFiles,
      at: new Date().toISOString(),
    }),
  );
}
export function readLocalListingDraft(
  storage: DraftStorage,
  key: string,
  base: ListingDraft,
): LocalListingDraft & { restored: boolean } {
  const fallback = {
    draft: base,
    cover: 0,
    serverId: null,
    serverVersion: 0,
    hasLocalFiles: false,
    restored: false,
  };
  try {
    const raw = JSON.parse(storage.getItem(key) || 'null');
    if (!raw?.draft) return fallback;
    const draft = { ...base };
    for (const field of Object.keys(base) as (keyof ListingDraft)[]) {
      if (typeof base[field] === 'string' && typeof raw.draft[field] === 'string')
        Object.assign(draft, { [field]: raw.draft[field] });
      if (typeof base[field] === 'boolean' && typeof raw.draft[field] === 'boolean')
        Object.assign(draft, { [field]: raw.draft[field] });
    }
    for (const field of ['equipment', 'amenities'] as const)
      if (
        Array.isArray(raw.draft[field]) &&
        raw.draft[field].length <= 40 &&
        raw.draft[field].every((value: unknown) => typeof value === 'string')
      )
        draft[field] = raw.draft[field];
    if (
      Array.isArray(raw.draft.fees) &&
      raw.draft.fees.length <= 30 &&
      raw.draft.fees.every(
        (value: Record<string, unknown>) =>
          value &&
          ['id', 'name', 'amount', 'unit'].every((field) => typeof value[field] === 'string') &&
          ['FIXED', 'USAGE', 'NEGOTIATED', 'UNKNOWN'].includes(String(value.mode)),
      )
    )
      draft.fees = raw.draft.fees;
    return {
      restored: true,
      draft,
      cover: Number.isInteger(raw.cover) && raw.cover >= 0 && raw.cover < 5 ? raw.cover : 0,
      serverId:
        typeof raw.serverId === 'string' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(raw.serverId)
          ? raw.serverId
          : null,
      serverVersion:
        Number.isInteger(raw.serverVersion) && raw.serverVersion >= 0 ? raw.serverVersion : 0,
      hasLocalFiles: raw.hasLocalFiles === true,
    };
  } catch {
    return fallback;
  }
}
