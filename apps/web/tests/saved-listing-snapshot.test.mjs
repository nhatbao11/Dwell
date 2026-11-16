import assert from 'node:assert/strict';
import { test } from 'node:test';
import { savedListingSnapshot } from '../src/features/rentals/utils/saved-listing-snapshot.ts';

const listing = {
  id: 'real-listing',
  title: 'Phòng trọ có cửa sổ',
  typeLabel: 'Phòng trọ',
  areaSqm: 25,
  basePriceMonthly: 3000000,
  depositAmount: null,
  maxTenants: 2,
  minimumLeaseMonths: 6,
  availableFrom: null,
  updatedAt: '2026-11-05T09:00:00Z',
  costNote: 'Người đăng khai báo',
  property: {
    propertyType: 'BOARDING_HOUSE',
    province: 'TP. Hồ Chí Minh',
    district: 'Quận 1',
    ward: 'Phường Bến Thành',
  },
  image: { src: '/room.webp', alt: 'Phòng trọ', credit: 'Chủ nhà' },
  amenities: ['Wifi/Internet'],
  fees: [
    { name: 'Điện', kind: 'USAGE', amount: 4000, unit: 'đ/kWh' },
    { name: 'Phí khác', kind: 'UNKNOWN', amount: null, unit: 'đ/tháng' },
  ],
};
test('saved real listings retain public summary fields across storage, without copying contact or detail payloads', () => {
  const snapshot = savedListingSnapshot({
    ...listing,
    advertiser: { phone: '0912345678' },
    gallery: [{ src: 'large.webp' }],
    privateAddress: 'Địa chỉ riêng',
  });
  assert.deepEqual(JSON.parse(JSON.stringify(snapshot)), listing);
  assert.equal(JSON.stringify(snapshot).includes('0912345678'), false);
  assert.equal(Object.hasOwn(snapshot, 'gallery'), false);
  assert.equal(Object.hasOwn(snapshot, 'privateAddress'), false);
});
test('invalid local snapshots are ignored rather than breaking saved cards', () => {
  for (const value of [
    null,
    {},
    { ...listing, property: null },
    { ...listing, fees: [{ kind: 'FIXED', amount: 'bad' }] },
    { ...listing, amenities: [3] },
  ]) {
    assert.equal(savedListingSnapshot(value), undefined);
  }
});

test('saved snapshots retain valid map coordinates and omit malformed coordinates', () => {
  const location = { latitude: 10.8, longitude: 106.7 };
  assert.deepEqual(savedListingSnapshot({ ...listing, location }).location, location);
  for (const location of [
    { latitude: 91, longitude: 106 },
    { latitude: 10, longitude: 181 },
    { latitude: NaN, longitude: 106 },
    { latitude: '10.8', longitude: 106 },
    null,
  ]) {
    assert.equal(savedListingSnapshot({ ...listing, location }).location, undefined);
  }
});

test('saved snapshots preserve the newly public street address', () => {
  const property = { ...listing.property, addressLine: '123 Nguyễn Trãi' };
  assert.deepEqual(savedListingSnapshot({ ...listing, property }).property, property);
});

test('commercial snapshots retain unknown occupancy and negotiated lease without inventing values', () => {
  const commercial = {
    ...listing,
    typeLabel: 'Mặt bằng',
    property: { ...listing.property, propertyType: 'COMMERCIAL_SPACE' },
    maxTenants: null,
    minimumLeaseMonths: null,
  };
  assert.deepEqual(savedListingSnapshot(commercial), commercial);
});
