import assert from 'node:assert/strict';
import { test } from 'node:test';
import { UploadScheduler } from '../src/features/landlord/upload-scheduler.ts';

test('uploads cap concurrency at two, deduplicate the same file and release slots without waiting for processing', async () => {
  let active = 0,
    peak = 0,
    calls = 0;
  const scheduler = new UploadScheduler(async (file) => {
    calls++;
    active++;
    peak = Math.max(active, peak);
    await new Promise((r) => setTimeout(r, 5));
    active--;
    return file.name;
  });
  const files = Array.from({ length: 8 }, (_, i) => new File(['x'], `file-${i}`));
  const first = scheduler.prepare(files[0]);
  assert.equal(scheduler.prepare(files[0]), first);
  assert.deepEqual(
    await Promise.all(files.map((file) => scheduler.prepare(file))),
    files.map((file) => file.name),
  );
  assert.equal(peak, 2);
  assert.equal(calls, 8);
});

test('a failed file can be retried without uploading successful siblings again', async () => {
  let fail = true,
    goodCalls = 0;
  const scheduler = new UploadScheduler(async (file) => {
    if (file.name === 'bad' && fail) throw new Error('offline');
    if (file.name === 'good') goodCalls++;
    return file.name;
  });
  const good = new File(['g'], 'good'),
    bad = new File(['b'], 'bad');
  await scheduler.prepare(good);
  await assert.rejects(scheduler.prepare(bad));
  fail = false;
  assert.equal(await scheduler.prepare(bad), 'bad');
  await scheduler.prepare(good);
  assert.equal(goodCalls, 1);
});
