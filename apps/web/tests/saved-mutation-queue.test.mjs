import assert from 'node:assert/strict';
import { test } from 'node:test';
import { enqueueSavedMutation } from '../src/features/rentals/utils/saved-mutation-queue.ts';

test('saved mutations for one item preserve intent order while unrelated items run independently', async () => {
  const events = [];
  let releaseFirst;
  const firstGate = new Promise((resolve) => (releaseFirst = resolve));
  const first = enqueueSavedMutation('listing-a', async () => {
    events.push('save-a:start');
    await firstGate;
    events.push('save-a:end');
  });
  const second = enqueueSavedMutation('listing-a', async () => {
    events.push('remove-a');
  });
  const independent = enqueueSavedMutation('listing-b', async () => {
    events.push('save-b');
  });
  await independent;
  assert.deepEqual(events, ['save-a:start', 'save-b']);
  releaseFirst();
  await Promise.all([first, second]);
  assert.deepEqual(events, ['save-a:start', 'save-b', 'save-a:end', 'remove-a']);
});

test('a failed mutation does not prevent the next intent for the same item', async () => {
  const events = [];
  const failed = enqueueSavedMutation('search-a', async () => {
    events.push('save');
    throw new Error('network');
  });
  const next = enqueueSavedMutation('search-a', async () => {
    events.push('remove');
  });
  await assert.rejects(failed);
  await next;
  assert.deepEqual(events, ['save', 'remove']);
});
