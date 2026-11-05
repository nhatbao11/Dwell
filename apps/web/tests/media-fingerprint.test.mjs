import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mediaFingerprint } from '../src/features/landlord/media-fingerprint.ts';

test('file selection and upload reuse one fingerprint read, without sharing hashes between different files', async () => {
  const file = new File(['same content'], 'photo.jpg', { type: 'image/jpeg' });
  const original = file.arrayBuffer.bind(file);
  let reads = 0;
  file.arrayBuffer = () => {
    reads++;
    return original();
  };
  const [selection, upload] = await Promise.all([mediaFingerprint(file), mediaFingerprint(file)]);
  assert.equal(selection, upload);
  assert.equal(reads, 1);
  assert.equal(await mediaFingerprint(file), selection);
  assert.equal(reads, 1);
  const changed = new File(['different content'], 'photo.jpg', { type: 'image/jpeg' });
  assert.notEqual(await mediaFingerprint(changed), selection);
});
