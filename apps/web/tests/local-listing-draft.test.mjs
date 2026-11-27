import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDraft, validateStep } from '../src/features/landlord/wizard/model.ts';
import {
  readLocalListingDraft,
  saveLocalListingDraft,
  saveNamedLocalDraft,
  listLocalDrafts,
  removeNamedLocalDraft,
  localDraftKey,
} from '../src/features/landlord/local-listing-draft.ts';
import { submitListing } from '../src/features/landlord/submit-listing.ts';
import { validateVideoMetadata } from '../src/features/landlord/video-validation.ts';

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  };
}

test('saving/reloading local drafts makes no requests and isolates accounts and listing keys', (t) => {
  t.mock.method(globalThis, 'fetch', () => {
    throw new Error('Local save must not contact API');
  });
  const storage = memoryStorage(),
    base = createDraft();
  const draft = {
    ...base,
    title: 'Nội dung nháp trên thiết bị',
    rent: '3000000',
    mediaConsent: true,
  };
  saveLocalListingDraft(storage, 'owner-a:new', {
    draft,
    cover: 0,
    serverId: null,
    serverVersion: 0,
    hasLocalFiles: true,
  });
  const restored = readLocalListingDraft(storage, 'owner-a:new', base);
  assert.equal(restored.draft.title, draft.title);
  assert.equal(restored.cover, 0);
  assert.equal(restored.hasLocalFiles, true);
  assert.equal(restored.restored, true);
  assert.equal(readLocalListingDraft(storage, 'owner-b:new', base).restored, false);
  assert.equal(readLocalListingDraft(storage, 'owner-a:another', base).restored, false);
  assert.equal(globalThis.fetch.mock.callCount(), 0);
});

test('invalid storage data recovers safely, and write failures surface instead of claiming success', () => {
  const storage = memoryStorage(),
    base = createDraft();
  storage.setItem('draft', '{');
  assert.equal(readLocalListingDraft(storage, 'draft', base).restored, false);
  storage.setItem(
    'draft',
    JSON.stringify({
      draft: { title: 42, fees: [{ mode: 'broken' }], amenities: [false] },
      serverId: 'bad-id',
      serverVersion: -1,
      cover: 99,
    }),
  );
  const read = readLocalListingDraft(storage, 'draft', base);
  assert.equal(read.draft.title, base.title);
  assert.deepEqual(read.draft.fees, base.fees);
  assert.equal(read.serverId, null);
  assert.equal(read.serverVersion, 0);
  assert.equal(read.cover, 0);
  assert.throws(
    () =>
      saveLocalListingDraft(
        {
          ...storage,
          setItem() {
            throw new Error('quota');
          },
        },
        'draft',
        read,
      ),
    /quota/,
  );
});

test('final confirmation uploads and waits before writing a listing, checkpoints before submitting', async () => {
  const calls = [],
    media = [{ assetId: 'image', slot: 'photo-0' }],
    saved = { id: 'listing', version: 3 };
  const result = await submitListing({
    upload: async () => {
      calls.push('upload');
      return media;
    },
    wait: async (ids) => {
      assert.deepEqual(ids, ['image']);
      calls.push('ready');
      return [];
    },
    save: async (refs) => {
      assert.deepEqual(refs, media);
      calls.push('save');
      return saved;
    },
    checkpoint: (value) => {
      assert.equal(value, saved);
      calls.push('checkpoint');
    },
    submit: async (value) => {
      assert.equal(value.version, 3);
      calls.push('submit');
      return { ...value, version: 4 };
    },
  });
  assert.equal(result.version, 4);
  assert.deepEqual(calls, ['upload', 'ready', 'save', 'checkpoint', 'submit']);
});

test('rejected/pending media never causes an early server listing write', async () => {
  let writes = 0;
  await assert.rejects(
    submitListing({
      upload: async () => [{ assetId: 'video', slot: 'video' }],
      wait: async () => {
        throw new Error('media rejected');
      },
      save: async () => {
        writes++;
      },
      checkpoint() {},
      submit: async () => {
        writes++;
      },
    }),
    /media rejected/,
  );
  assert.equal(writes, 0);
});

test('browser accepts HD video without duration checks and retains 4K limit', () => {
  for (const [videoWidth, videoHeight] of [
    [1280, 720],
    [720, 1280],
    [1920, 1080],
    [2160, 3840],
  ])
    assert.doesNotThrow(() => validateVideoMetadata({ duration: 30, videoWidth, videoHeight }));
  assert.throws(
    () => validateVideoMetadata({ duration: 30, videoWidth: 960, videoHeight: 540 }),
    /tối thiểu HD:/,
  );
  for (const duration of [0, 0.5, 2, 29, 30, 61, 120, Infinity, NaN])
    assert.doesNotThrow(() =>
      validateVideoMetadata({ duration, videoWidth: 1280, videoHeight: 720 }),
    );
  assert.throws(
    () => validateVideoMetadata({ duration: 30, videoWidth: 7680, videoHeight: 4320 }),
    /tối đa 4K/,
  );
});

test('file selection immediately creates a local preview without reading metadata or making requests', async (t) => {
  const { videoMime, createLocalVideo } =
    await import('../src/features/landlord/video-validation.ts');
  for (const type of ['', 'application/octet-stream', 'video/quicktime', 'video/x-quicktime'])
    assert.equal(videoMime({ name: 'PHONE.MOV', type }), 'video/quicktime');
  assert.equal(videoMime({ name: 'PHONE.MP4', type: '' }), 'video/mp4');
  assert.equal(videoMime({ name: 'clip.avi', type: 'video/x-msvideo' }), null);
  t.mock.method(globalThis, 'fetch', () => {
    throw new Error('No upload before final confirmation');
  });
  const previous = globalThis.document;
  globalThis.document = {
    createElement() {
      throw new Error('Selection must not wait for a hidden player');
    },
  };
  try {
    for (const [name, type] of [
      ['phone.mov', 'video/quicktime'],
      ['phone.mp4', 'video/mp4'],
    ]) {
      const file = new File(['local file bytes'], name, { type });
      const video = createLocalVideo(file);
      assert.equal(video instanceof Promise, false);
      assert.equal(video.file, file);
      assert.match(video.src, /^blob:/);
      assert.equal(video.seconds, 0);
      URL.revokeObjectURL(video.src);
    }
    assert.equal(globalThis.fetch.mock.callCount(), 0);
  } finally {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
});

test('named drafts keep separate text/steps per account and deleting one never deletes another', () => {
  const storage = memoryStorage();
  const base = createDraft();
  const a = 'a0000000-0000-4000-8000-000000000001';
  const b = 'b0000000-0000-4000-8000-000000000002';
  const snapshot = {
    draft: { ...base, title: 'Nháp A', rent: '3000000' },
    step: 4,
    cover: 2,
    serverId: null,
    serverVersion: 0,
    hasLocalFiles: true,
  };
  saveNamedLocalDraft(storage, 'owner-a', a, snapshot);
  saveNamedLocalDraft(storage, 'owner-a', b, {
    ...snapshot,
    draft: { ...base, title: 'Nháp B' },
    step: 2,
  });
  assert.equal(listLocalDrafts(storage, 'owner-a').length, 2);
  assert.equal(listLocalDrafts(storage, 'owner-b').length, 0);
  const restored = readLocalListingDraft(storage, localDraftKey('owner-a', a), base);
  assert.equal(restored.draft.title, 'Nháp A');
  assert.equal(restored.step, 4);
  assert.equal(restored.hasLocalFiles, true);
  assert.equal(restored.serverId, null);
  removeNamedLocalDraft(storage, 'owner-a', a);
  assert.equal(listLocalDrafts(storage, 'owner-a').length, 1);
  assert.equal(readLocalListingDraft(storage, localDraftKey('owner-a', a), base).restored, false);
  assert.equal(
    readLocalListingDraft(storage, localDraftKey('owner-a', b), base).draft.title,
    'Nháp B',
  );
});

test('drafts restore visited steps independently of the current step and reject invalid progress entries', () => {
  const storage = memoryStorage();
  saveLocalListingDraft(storage, 'wizard-progress', {
    draft: { ...createDraft(), latitude: 10.7735, longitude: 106.6915, locationConfirmed: true },
    cover: 0,
    serverId: null,
    serverVersion: 0,
    hasLocalFiles: false,
    step: 1,
    visitedSteps: [1, 2, 3],
  });
  const restored = readLocalListingDraft(storage, 'wizard-progress', createDraft());
  assert.deepEqual(restored.visitedSteps, [1, 2, 3]);
  assert.equal(restored.step, 1);
  assert.equal(restored.draft.locationConfirmed, true);
  assert.equal(restored.draft.latitude, 10.7735);
  const raw = JSON.parse(storage.getItem('wizard-progress'));
  raw.visitedSteps = [1, 2, 2, 0, 8, '3', null];
  storage.setItem('wizard-progress', JSON.stringify(raw));
  assert.deepEqual(
    readLocalListingDraft(storage, 'wizard-progress', createDraft()).visitedSteps,
    [1, 2],
  );
});

test('saved drafts retain only valid asset references and never serialize upload URLs or files', () => {
  const storage = memoryStorage();
  const base = createDraft();
  const media = [
    {
      slot: 'photo-0',
      assetId: 'f0000000-0000-4000-8000-000000000001',
      uploadUrl: 'https://secret.example.test',
      file: new File(['bytes'], 'photo.jpg'),
    },
    { slot: 'video', assetId: 'f0000000-0000-4000-8000-000000000002' },
  ];
  saveLocalListingDraft(storage, 'draft-media', {
    draft: base,
    cover: 0,
    serverId: null,
    serverVersion: 0,
    hasLocalFiles: false,
    media,
  });
  const raw = storage.getItem('draft-media');
  assert.equal(raw.includes('secret.example.test'), false);
  assert.equal(raw.includes('photo.jpg'), false);
  assert.deepEqual(
    readLocalListingDraft(storage, 'draft-media', base).media,
    media.map(({ slot, assetId }) => ({ slot, assetId })),
  );
  const corrupted = JSON.parse(raw);
  corrupted.media.push(
    { slot: 'photo-9', assetId: media[0].assetId },
    { slot: 'photo-1', assetId: 'blob:invalid' },
  );
  storage.setItem('draft-media', JSON.stringify(corrupted));
  assert.equal(readLocalListingDraft(storage, 'draft-media', base).media.length, 2);
});

test('legacy terms/review progress migrates to the six-step wizard without losing draft data', () => {
  const storage = memoryStorage();
  const draft = {
    ...createDraft(),
    minLease: '24',
    maxTenants: '3',
    otherRules: 'Giữ vệ sinh chung.',
  };
  for (const [legacyStep, expected] of [
    [5, 2],
    [6, 5],
    [7, 6],
  ]) {
    storage.setItem(
      'legacy',
      JSON.stringify({ draft, step: legacyStep, visitedSteps: [1, 2, 3, 4, 5, 6, 7] }),
    );
    const restored = readLocalListingDraft(storage, 'legacy', createDraft());
    assert.equal(restored.step, expected);
    assert.deepEqual(restored.visitedSteps, [1, 2, 3, 4, 5, 6]);
    assert.equal(restored.draft.minLease, '24');
    assert.equal(restored.draft.otherRules, draft.otherRules);
  }
  saveNamedLocalDraft(storage, 'owner', '10000000-0000-4000-8000-000000000001', {
    draft,
    step: 5,
    visitedSteps: [1, 2, 3, 4, 5],
    cover: 0,
    serverId: null,
    serverVersion: 0,
    hasLocalFiles: false,
  });
  assert.equal(
    listLocalDrafts(storage, 'owner')[0].step,
    5,
    'new review step does not migrate twice',
  );
});

test('rental term validation belongs to step 2 and contact validation belongs to step 5', () => {
  const draft = {
    ...createDraft(),
    minLease: '6',
    contractMonths: '3',
    maxTenants: '0',
    curfew: 'Có quy định giờ giấc',
    closeTime: '25:00',
    noise: 'Có khung giờ hạn chế',
    quietStart: 'invalid',
  };
  const errors = validateStep(2, draft, [], null);
  for (const field of ['contractMonths', 'maxTenants', 'closeTime', 'quietStart'])
    assert.ok(errors[field], field);
  const reviewErrors = validateStep(5, draft, [], null);
  assert.ok(reviewErrors.contactName);
  assert.ok(reviewErrors.phone);
  assert.equal(reviewErrors.contractMonths, undefined);

  const photos = Array.from({ length: 5 }, (_, i) => ({
    fingerprint: `fp-${i}`,
    src: `blob:${i}`,
    name: `p-${i}.jpg`,
    width: 1280,
    height: 720,
    size: 1000,
  }));
  assert.deepEqual(
    validateStep(3, { ...draft, mediaConsent: true }, photos, null),
    {},
    'step 3 allows submitting without a video when 5 photos and consent are present',
  );
  assert.equal(
    validateStep(3, { ...draft, mediaConsent: true }, photos, {
      src: 'blob:v',
      name: 'v.mp4',
      seconds: 10,
      size: 1000,
      width: 640,
      height: 360,
      validationError: 'Video cần tối thiểu HD: 1280 × 720 hoặc 720 × 1280 px.',
    }).video,
    'Video cần tối thiểu HD: 1280 × 720 hoặc 720 × 1280 px.',
  );
});
