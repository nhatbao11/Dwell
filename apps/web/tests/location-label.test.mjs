import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  fullPublicLocationLabel,
  publicAreaLabel,
  searchableArea,
} from '../src/lib/location-label.ts';

test('public location labels support two-level and legacy addresses without empty separators', () => {
  const current = {
    ward: 'Phường Bến Thành',
    district: '',
    province: 'Thành phố Hồ Chí Minh',
  };
  assert.equal(publicAreaLabel(current), 'Phường Bến Thành, Thành phố Hồ Chí Minh');
  assert.equal(fullPublicLocationLabel(current), 'Phường Bến Thành, Thành phố Hồ Chí Minh');
  assert.equal(searchableArea(current), 'Thành phố Hồ Chí Minh');

  const legacy = { ...current, district: 'Quận 1' };
  assert.equal(publicAreaLabel(legacy), 'Phường Bến Thành, Quận 1');
  assert.equal(fullPublicLocationLabel(legacy), 'Phường Bến Thành, Quận 1, Thành phố Hồ Chí Minh');
  assert.equal(searchableArea(legacy), 'Quận 1');
});

test('detail labels include the publisher street address without empty or duplicate area parts', () => {
  const location = {
    addressLine: '  123 Nguyễn Trãi  ',
    ward: 'Phường Bến Thành',
    district: '',
    province: 'Thành phố Hồ Chí Minh',
  };
  assert.equal(
    fullPublicLocationLabel(location),
    '123 Nguyễn Trãi, Phường Bến Thành, Thành phố Hồ Chí Minh',
  );
  assert.equal(
    publicAreaLabel(location),
    'Phường Bến Thành, Thành phố Hồ Chí Minh',
    'summary area labels do not grow a street address',
  );
  assert.equal(
    fullPublicLocationLabel({ ...location, addressLine: '', district: location.ward }),
    'Phường Bến Thành, Thành phố Hồ Chí Minh',
  );
});
