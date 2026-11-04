import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ShortLivedCache } from '../src/lib/short-lived-cache.ts';

test('read cache deduplicates concurrent requests, expires, and bounds stored entries', async () => {
  const cache = new ShortLivedCache(10, 2);
  let calls = 0;
  const fetcher = async () => ++calls;
  assert.deepEqual(
    await Promise.all([cache.read('admin:a', fetcher), cache.read('admin:a', fetcher)]),
    [1, 1],
  );
  assert.equal(await cache.read('admin:a', fetcher), 1);
  assert.equal(await cache.read('other-admin:a', fetcher), 2);
  await cache.read('admin:b', fetcher);
  assert.equal(await cache.read('admin:a', fetcher), 4);
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(await cache.read('admin:a', fetcher), 5);
});

test('invalidation prevents a pending stale response from repopulating the cache', async () => {
  const cache = new ShortLivedCache();
  let complete;
  const old = cache.read(
    'a',
    () =>
      new Promise((resolve) => {
        complete = resolve;
      }),
  );
  await Promise.resolve();
  cache.clear();
  assert.equal(await cache.read('a', async () => 'new'), 'new');
  complete('old');
  assert.equal(await old, 'old');
  assert.equal(await cache.read('a', async () => 'wrong'), 'new');
});

test('failed reads are never cached', async () => {
  const cache = new ShortLivedCache();
  await assert.rejects(
    cache.read('a', async () => {
      throw new Error('unavailable');
    }),
  );
  assert.equal(await cache.read('a', async () => 'recovered'), 'recovered');
});
