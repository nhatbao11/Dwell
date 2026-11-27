import type { ListingDraft, ListingMediaRef } from '@dwell/types';

const LISTING_WIZARD_VERSION = 2;

/** Old drafts had a separate terms step before review and receipt. */
function restoreWizardStep(step: number, version?: number): number {
  const current = version === LISTING_WIZARD_VERSION;
  if (!Number.isInteger(step) || step < 1 || step > (current ? 6 : 7)) return 1;
  if (current || step < 5) return step;
  return step === 5 ? 2 : step - 1;
}

export interface LocalListingDraft {
  draft: ListingDraft;
  cover: number;
  serverId: string | null;
  serverVersion: number;
  hasLocalFiles: boolean;
  media?: ListingMediaRef[];
  step?: number;
  visitedSteps?: number[];
}
type DraftStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** Store form data and owned asset references; never store Files, blob URLs or upload grants. */
export function saveLocalListingDraft(
  storage: DraftStorage,
  key: string,
  value: LocalListingDraft,
) {
  const savedAt = new Date().toISOString();
  storage.setItem(
    key,
    JSON.stringify({
      wizardVersion: LISTING_WIZARD_VERSION,
      draft: value.draft,
      cover: value.cover,
      serverId: value.serverId,
      serverVersion: value.serverVersion,
      hasLocalFiles: value.hasLocalFiles,
      media: value.media?.map(({ slot, assetId }) => ({ slot, assetId })),
      step: value.step || 1,
      visitedSteps: value.visitedSteps,
      at: savedAt,
    }),
  );
  return savedAt;
}
export function readLocalListingDraft(
  storage: DraftStorage,
  key: string,
  base: ListingDraft,
): LocalListingDraft & { restored: boolean; savedAt?: string } {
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
    if (Number.isFinite(raw.draft.latitude) && Number.isFinite(raw.draft.longitude)) {
      draft.latitude = raw.draft.latitude;
      draft.longitude = raw.draft.longitude;
      draft.locationConfirmed = raw.draft.locationConfirmed === true;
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
      media: Array.isArray(raw.media)
        ? raw.media
            .slice(0, 30)
            .flatMap((ref: Record<string, unknown>) =>
              ref &&
              typeof ref.slot === 'string' &&
              /^(photo-[0-4]|extra-\d{1,2}|video)$/.test(ref.slot) &&
              typeof ref.assetId === 'string' &&
              /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ref.assetId)
                ? [{ slot: ref.slot, assetId: ref.assetId }]
                : [],
            )
        : undefined,
      visitedSteps: Array.isArray(raw.visitedSteps)
        ? [
            ...new Set<number>(
              raw.visitedSteps
                .filter(
                  (value: unknown): value is number =>
                    Number.isInteger(value) &&
                    Number(value) >= 1 &&
                    Number(value) <= (raw.wizardVersion === LISTING_WIZARD_VERSION ? 6 : 7),
                )
                .map((value: number) => restoreWizardStep(value, raw.wizardVersion)),
            ),
          ]
        : [],
      savedAt:
        typeof raw.at === 'string' && Number.isFinite(Date.parse(raw.at)) ? raw.at : undefined,
      draft,
      cover: Number.isInteger(raw.cover) && raw.cover >= 0 && raw.cover < 5 ? raw.cover : 0,
      serverId:
        typeof raw.serverId === 'string' &&
        /^(?:LST\d{3,}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(
          raw.serverId,
        )
          ? raw.serverId
          : null,
      serverVersion:
        Number.isInteger(raw.serverVersion) && raw.serverVersion >= 0 ? raw.serverVersion : 0,
      hasLocalFiles: raw.hasLocalFiles === true,
      step: restoreWizardStep(raw.step, raw.wizardVersion),
    };
  } catch {
    return fallback;
  }
}

export interface LocalDraftSummary {
  id: string;
  title: string;
  at: string;
  step: number;
  kind?: 'commercial';
  wizardVersion?: number;
}
export function localDraftKey(ownerId: string, id: string) {
  return `dwell:landlord:draft:${ownerId}:${id === 'legacy-new' ? 'new' : `local:${id}`}`;
}
function indexKey(ownerId: string) {
  return `dwell:landlord:drafts:${ownerId}:index`;
}
export function listLocalDrafts(storage: DraftStorage, ownerId: string): LocalDraftSummary[] {
  let entries: LocalDraftSummary[] = [];
  try {
    const raw = JSON.parse(storage.getItem(indexKey(ownerId)) || '[]');
    if (Array.isArray(raw))
      entries = raw
        .filter(
          (entry) =>
            entry &&
            typeof entry.id === 'string' &&
            /^[0-9a-f-]{36}$/i.test(entry.id) &&
            typeof entry.title === 'string' &&
            typeof entry.at === 'string' &&
            storage.getItem(localDraftKey(ownerId, entry.id)) !== null,
        )
        .map((entry) => ({
          ...entry,
          kind: entry.kind === 'commercial' ? ('commercial' as const) : undefined,
          step: restoreWizardStep(entry.step, entry.wizardVersion),
          wizardVersion: LISTING_WIZARD_VERSION,
        }));
  } catch {
    /* Ignore corrupt indices; never import another account's data. */
  }
  try {
    const legacy = JSON.parse(storage.getItem(localDraftKey(ownerId, 'legacy-new')) || 'null');
    if (legacy?.draft)
      entries.push({
        id: 'legacy-new',
        title: legacy.draft.title || 'Bản nháp cũ',
        at: legacy.at || '',
        step: 1,
      });
  } catch {
    /* Corrupt legacy drafts are not selectable. */
  }
  return entries.sort((a, b) => b.at.localeCompare(a.at));
}
export function saveNamedLocalDraft(
  storage: DraftStorage,
  ownerId: string,
  id: string,
  value: LocalListingDraft,
) {
  const entries = listLocalDrafts(storage, ownerId).filter(
    (entry) => entry.id !== id && entry.id !== 'legacy-new',
  );
  const savedAt = saveLocalListingDraft(storage, localDraftKey(ownerId, id), value);
  entries.unshift({
    wizardVersion: LISTING_WIZARD_VERSION,
    id,
    title: value.draft.title.trim() || 'Tin chưa có tiêu đề',
    at: savedAt,
    step: value.step || 1,
    ...(value.draft.type === 'Mặt bằng' ? { kind: 'commercial' as const } : {}),
  });
  storage.setItem(indexKey(ownerId), JSON.stringify(entries));
  return savedAt;
}
export function removeNamedLocalDraft(storage: DraftStorage, ownerId: string, id: string) {
  const entries = listLocalDrafts(storage, ownerId).filter(
    (entry) => entry.id !== id && entry.id !== 'legacy-new',
  );
  storage.removeItem(localDraftKey(ownerId, id));
  if (entries.length) storage.setItem(indexKey(ownerId), JSON.stringify(entries));
  else storage.removeItem(indexKey(ownerId));
}
