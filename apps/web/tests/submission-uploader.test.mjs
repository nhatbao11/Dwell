import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SubmissionUploader } from '../src/features/landlord/submission-uploader.ts';
const selection = () =>
  Array.from({ length: 6 }, (_, i) => ({
    slot: i === 5 ? 'video' : `photo-${i}`,
    file: new File(['file-' + i], `file-${i}.mp4`, { type: 'video/mp4' }),
  }));

test('staged pending assets skip reupload and processing waits, while final confirmation still runs', async () => {
  const calls = [],
    states = [];
  const uploader = new SubmissionUploader({
    hash: async () => {
      throw new Error('A staged file must not be hashed again');
    },
    mime: () => 'image/jpeg',
    prepare: async (body) => {
      assert.equal(body.files.length, 0);
      assert.equal(body.media.length, 6);
      calls.push('prepare');
      return {
        requestId: body.requestId,
        listing: { id: 'listing', version: 1 },
        grants: body.media.map((ref) => ({
          slot: ref.slot,
          id: ref.assetId,
          uploadUrl: 'https://unused.test',
        })),
      };
    },
    put: async () => {
      throw new Error('Already uploaded');
    },
    complete: async () => {
      calls.push('complete');
      return { moderationStatus: 'processing' };
    },
  });
  await uploader.run(
    {
      listingId: null,
      version: 0,
      draft: {},
      cover: 0,
      items: selection().map((item, i) => ({ ...item, assetId: `asset-${i}`, size: 5 })),
    },
    new AbortController().signal,
    () => {},
    () => {},
    (state) => states.push(state),
  );
  assert.deepEqual(calls, ['prepare', 'complete']);
  assert.equal(states.at(-1).stage, 'confirming');
  assert.equal(states.at(-1).percent, 100);
});

test('a failed final upload lets siblings finish and retry uploads only that file', async () => {
  let fail = true;
  const puts = [];
  const uploader = new SubmissionUploader({
    hash: async (f) => f.name,
    mime: (f) => f.type,
    prepare: async (body) => ({
      requestId: body.requestId,
      listing: { id: 'listing', version: 1 },
      grants: body.files.map((f) => ({
        id: f.slot,
        slot: f.slot,
        uploadUrl: 'https://upload.test',
      })),
    }),
    put: async (_file, grant) => {
      puts.push(grant.slot);
      if (grant.slot === 'photo-1' && fail) throw new Error('offline');
    },
    complete: async () => ({ moderationStatus: 'processing' }),
  });
  const input = { listingId: null, version: 0, draft: {}, cover: 0, items: selection() };
  const run = () =>
    uploader.run(
      input,
      new AbortController().signal,
      () => {},
      () => {},
    );
  await assert.rejects(run(), /offline/);
  assert.equal(puts.length, 6, 'healthy siblings finish even after one fails');
  fail = false;
  await run();
  assert.equal(puts.length, 7);
  assert.equal(puts.at(-1), 'photo-1');
});

test('final submission uses two API calls, uploads at most three files concurrently and starts video first without waiting for media processing', async () => {
  const calls = [],
    starts = [];
  let active = 0,
    max = 0;
  const listing = { id: 'listing', version: 2, state: 'uploading', moderationStatus: 'uploading' };
  const uploader = new SubmissionUploader({
    hash: async (f) => f.name,
    mime: (f) => f.type,
    prepare: async (body) => {
      calls.push('prepare');
      return {
        requestId: body.requestId,
        listing,
        grants: body.files.map((f) => ({
          slot: f.slot,
          id: f.slot,
          uploadUrl: 'https://upload.test/' + f.slot,
        })),
      };
    },
    put: async (f, g) => {
      starts.push(g.slot);
      active++;
      max = Math.max(active, max);
      await new Promise((r) => setTimeout(r, 5));
      active--;
    },
    complete: async () => {
      calls.push('complete');
      return { ...listing, state: 'processing', moderationStatus: 'processing' };
    },
  });
  const checkpoints = [];
  const r = await uploader.run(
    { listingId: null, version: 0, draft: { title: 'test' }, cover: 0, items: selection() },
    new AbortController().signal,
    () => {},
    (l) => checkpoints.push(l),
  );
  assert.deepEqual(calls, ['prepare', 'complete']);
  assert.equal(starts.length, 6);
  assert.equal(starts[0], 'video');
  assert.equal(max, 3);
  assert.equal(r.state, 'processing');
  assert.equal(checkpoints.length, 1);
});

test('location failure sends no file; a completion timeout retries the same attempt without uploading successful files again', async () => {
  const prepared = [],
    puts = [];
  let phase = 'location';
  const listing = { id: 'listing', version: 2, state: 'uploading', moderationStatus: 'uploading' };
  const uploader = new SubmissionUploader({
    hash: async (f) => f.name,
    mime: (f) => f.type,
    prepare: async (body) => {
      prepared.push(structuredClone(body));
      if (phase === 'location')
        throw Object.assign(new Error('Confirm location'), { code: 'LOCATION_REQUIRED' });
      return {
        requestId: body.requestId,
        listing,
        grants: body.files.map((f) => ({
          slot: f.slot,
          id: f.slot,
          uploadUrl: 'https://upload.test/' + f.slot,
        })),
      };
    },
    put: async (_f, g) => {
      puts.push(g.id);
    },
    complete: async () => {
      if (phase === 'timeout') throw new Error('Network timeout');
      return { ...listing, state: 'processing', moderationStatus: 'processing' };
    },
  });
  const input = {
    listingId: null,
    version: 0,
    draft: { title: 'test' },
    cover: 0,
    items: selection(),
  };
  const run = (x = input) =>
    uploader.run(
      x,
      new AbortController().signal,
      () => {},
      () => {},
    );
  await assert.rejects(run(), /Confirm location/);
  assert.equal(puts.length, 0);
  phase = 'timeout';
  await assert.rejects(run(), /Network timeout/);
  assert.equal(puts.length, 6);
  phase = 'success';
  await run({ ...input, listingId: 'listing', version: 2 });
  assert.equal(puts.length, 6);
  assert.deepEqual(prepared[1], prepared[2]);
});
