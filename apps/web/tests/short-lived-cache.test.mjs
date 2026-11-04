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

test('reads with AbortSignal preserve cache TTL, deduplicate in-flight requests, and isolate caller cancellation', async () => {
  const cache = new ShortLivedCache(5_000, 10);
  let networkCalls = 0;
  let underlyingAborted = false;

  const slowFetcher = (signal) =>
    new Promise((resolve, reject) => {
      networkCalls++;
      const timer = setTimeout(() => resolve(`value-${networkCalls}`), 25);
      signal.addEventListener(
        'abort',
        () => {
          underlyingAborted = true;
          clearTimeout(timer);
          reject(new DOMException('Aborted', 'AbortError'));
        },
        { once: true },
      );
    });

  // 1. Two concurrent callers with separate AbortSignals share one network request;
  // aborting caller 1 does NOT abort caller 2 or the underlying fetch.
  const c1 = new AbortController();
  const c2 = new AbortController();
  const p1 = cache.read('users:page1', slowFetcher, c1.signal);
  const p2 = cache.read('users:page1', slowFetcher, c2.signal);
  setTimeout(() => c1.abort(), 5);

  await assert.rejects(p1, (err) => err.name === 'AbortError');
  assert.equal(await p2, 'value-1');
  assert.equal(networkCalls, 1);
  assert.equal(underlyingAborted, false);

  // 2. Subsequent read with a new AbortSignal hits the TTL cache without a second network request.
  const c3 = new AbortController();
  assert.equal(await cache.read('users:page1', slowFetcher, c3.signal), 'value-1');
  assert.equal(networkCalls, 1);

  // 3. Aborting the sole subscriber cancels the underlying fetch and does not cache.
  const c4 = new AbortController();
  const p4 = cache.read('users:page2', slowFetcher, c4.signal);
  setTimeout(() => c4.abort(), 5);
  await assert.rejects(p4, (err) => err.name === 'AbortError');
  assert.equal(underlyingAborted, true);
});
