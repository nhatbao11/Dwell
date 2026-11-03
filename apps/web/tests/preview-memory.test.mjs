import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPreviewMemoryStore } from '../src/lib/preview-memory-store.ts';

test('updates survive a change of consumer and later writes use the latest state', () => {
  const store = createPreviewMemoryStore();
  const initial = { records: [] };
  store.update('feedback', initial, (current) => ({
    records: [...current.records, 'phản hồi mới'],
  }));
  const anotherScreenInitial = { records: [] };
  assert.deepEqual(store.read('feedback', anotherScreenInitial).records, ['phản hồi mới']);
  store.update('feedback', anotherScreenInitial, (current) => ({
    records: [...current.records, 'đã xử lý'],
  }));
  assert.deepEqual(store.read('feedback', initial).records, ['phản hồi mới', 'đã xử lý']);
});

test('unrelated features and fresh page instances do not share state', () => {
  const store = createPreviewMemoryStore();
  store.update('feedback', [], ['mới']);
  assert.deepEqual(store.read('collaboration', []), []);
  assert.deepEqual(createPreviewMemoryStore().read('feedback', []), []);
});

test('only affected mounted consumers receive updates, and unmounted consumers stop receiving them', () => {
  const store = createPreviewMemoryStore();
  let first = 0,
    second = 0,
    other = 0;
  const unsubscribe = store.subscribe('feedback', () => first++);
  store.subscribe('feedback', () => second++);
  store.subscribe('collaboration', () => other++);
  store.update('feedback', 0, (value) => value + 1);
  unsubscribe();
  store.update('feedback', 0, (value) => value + 1);
  store.update('feedback', 0, (value) => value);
  assert.deepEqual([first, second, other], [1, 2, 0]);
});
