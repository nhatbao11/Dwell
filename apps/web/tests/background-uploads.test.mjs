import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BackgroundUploads } from '../src/features/landlord/background-uploads.ts';
const signal = () => new AbortController().signal;
const tick = () => new Promise((resolve) => setImmediate(resolve));

test('background uploads require explicit start, cap at two, share requests and report progress', async () => {
  let active = 0,
    peak = 0,
    calls = 0;
  const files = Array.from({ length: 6 }, (_, i) => new File(['bytes'], `photo-${i}.jpg`));
  const uploads = new BackgroundUploads(async (file, _signal, progress) => {
    calls++;
    active++;
    peak = Math.max(peak, active);
    progress(2);
    await tick();
    active--;
    return file.name;
  });
  uploads.retain(files);
  assert.equal(calls, 0);
  assert.equal((await uploads.wait(files, signal())).size, 0);
  uploads.start(files);
  uploads.start(files);
  const completed = await uploads.wait(files, signal());
  assert.equal(completed.size, 6);
  assert.equal(calls, 6);
  assert.equal(peak, 2);
  await tick();
  assert.ok(
    uploads
      .getSnapshot()
      .every((entry) => entry.status === 'uploaded' && entry.loaded === entry.file.size),
  );
});

test('failed file retries independently, successful file is reused and final submission can fall back for a failed file', async () => {
  const calls = new Map();
  let fail = true;
  const good = new File(['good'], 'good.jpg'),
    bad = new File(['bad'], 'bad.jpg');
  const uploads = new BackgroundUploads(async (file) => {
    calls.set(file, (calls.get(file) || 0) + 1);
    if (file === bad && fail) throw new Error('offline');
    return file.name;
  });
  uploads.start([good, bad]);
  const partial = await uploads.wait([good, bad], signal());
  assert.equal(partial.get(good), 'good.jpg');
  assert.equal(partial.has(bad), false);
  fail = false;
  uploads.start([good, bad]);
  assert.equal((await uploads.wait([good, bad], signal())).size, 2);
  assert.equal(calls.get(good), 1);
  assert.equal(calls.get(bad), 2);
});

test('removing active and queued files aborts their requests without starting removed queued work', async () => {
  const files = [0, 1, 2].map((i) => new File(['x'], `${i}.jpg`));
  const started = [];
  const uploads = new BackgroundUploads(
    (file, taskSignal) =>
      new Promise((_resolve, reject) => {
        started.push(file);
        taskSignal.addEventListener('abort', () => reject(taskSignal.reason), { once: true });
      }),
  );
  uploads.start(files);
  await tick();
  const pending = uploads.wait(files, signal());
  uploads.cancelAll();
  assert.equal((await pending).size, 0);
  await tick();
  assert.equal(started.length, 2);
  assert.equal(uploads.getSnapshot().length, 0);
});

test('old staging receipts are not reused after the safety window', async (t) => {
  let now = 100000;
  t.mock.method(Date, 'now', () => now);
  const file = new File(['x'], 'expired.jpg');
  let calls = 0;
  const uploads = new BackgroundUploads(async () => `asset-${++calls}`);
  uploads.start([file]);
  assert.equal((await uploads.wait([file], signal())).get(file), 'asset-1');
  now += 46 * 60000;
  assert.equal((await uploads.wait([file], signal())).size, 0);
  uploads.start([file]);
  assert.equal((await uploads.wait([file], signal())).get(file), 'asset-2');
});

test('a reused server grant keeps its original expiry rather than extending it after retry', async (t) => {
  let now = 100000;
  t.mock.method(Date, 'now', () => now);
  const expiresAt = now + 20 * 60000;
  const file = new File(['x'], 'reused.jpg');
  const uploads = new BackgroundUploads(async () => ({ id: 'same-asset', expiresAt }));
  uploads.start([file]);
  assert.equal((await uploads.wait([file], signal())).size, 1);
  now += 11 * 60000;
  assert.equal((await uploads.wait([file], signal())).size, 0);
  uploads.start([file]);
  assert.equal(
    (await uploads.wait([file], signal())).size,
    0,
    'retry cannot extend a reused server grant',
  );
});
