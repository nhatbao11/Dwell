import assert from 'node:assert/strict';
import { test } from 'node:test';
import { googleMapsLinks } from '../src/features/rentals/utils/google-maps.ts';

test('maps use the published coordinates instead of guessing from an address', () => {
  const urls = googleMapsLinks({ latitude: 10.8, longitude: 106.7 }, '123 Đường A');
  assert.equal(new URL(urls.embed).hostname, 'www.google.com');
  assert.equal(new URL(urls.embed).searchParams.get('q'), '10.8,106.7');
  assert.equal(new URL(urls.embed).searchParams.get('output'), 'embed');
  assert.equal(new URL(urls.open).searchParams.get('api'), '1');
  assert.equal(new URL(urls.open).searchParams.get('query'), '10.8,106.7');
  assert.equal(new URL(urls.directions).searchParams.get('destination'), '10.8,106.7');
  assert.equal(urls.hasPoint, true);
});

test('legacy/invalid coordinates fall back to the full address without fabricating a pin', () => {
  const address = '123/4 Đường A & B, Phường C';
  for (const location of [
    undefined,
    { latitude: 91, longitude: 106 },
    { latitude: 10, longitude: NaN },
  ]) {
    const urls = googleMapsLinks(location, address);
    assert.equal(new URL(urls.embed).searchParams.get('q'), address);
    assert.equal(urls.hasPoint, false);
  }
  assert.equal(googleMapsLinks(undefined, ''), null);
  assert.equal(
    new URL(googleMapsLinks({ latitude: 0, longitude: 0 }, '').open).searchParams.get('query'),
    '0,0',
  );
});
