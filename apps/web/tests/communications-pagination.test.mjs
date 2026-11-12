import assert from 'node:assert/strict';
import { test } from 'node:test';
import { collectCursorPages } from '../src/features/account/data/cursor-pages.ts';

test('conversation and appointment lists follow all cursors and deduplicate moving rows', async () => {
  const calls = [];
  const items = await collectCursorPages(async (cursor) => {
    calls.push(cursor);
    if (!cursor) return { items: [{ id: 'a', value: 'new' }], nextCursor: 'a' };
    if (cursor === 'a') return { items: [{ id: 'a', value: 'old' }, { id: 'b' }], nextCursor: 'b' };
    return { items: [{ id: 'c' }] };
  });
  assert.deepEqual(calls, [undefined, 'a', 'b']);
  assert.deepEqual(items, [{ id: 'a', value: 'new' }, { id: 'b' }, { id: 'c' }]);
});

test('broken repeated cursors fail instead of looping forever', async () => {
  let calls = 0;
  await assert.rejects(
    collectCursorPages(async () => {
      calls++;
      return { items: [], nextCursor: 'same' };
    }),
    /trang dữ liệu/,
  );
  assert.equal(calls, 2);
});

test('a later page failure is reported rather than returning a silently truncated list', async () => {
  await assert.rejects(
    collectCursorPages(async (cursor) => {
      if (cursor) throw new Error('offline');
      return { items: [{ id: 'a' }], nextCursor: 'a' };
    }),
    /offline/,
  );
});
