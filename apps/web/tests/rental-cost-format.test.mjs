import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatMoney, formatRentalCost } from '../src/lib/format.ts';

test('rental charges show explicit zero as free without appending a unit', () => {
  assert.equal(formatRentalCost(0), 'Miễn phí');
  assert.equal(formatRentalCost(0, '/kWh'), 'Miễn phí');
  assert.equal(formatRentalCost(0, '/tháng'), 'Miễn phí');
});

test('unknown rental charges remain distinct from free and ordinary money keeps its numeric format', () => {
  assert.equal(formatRentalCost(null, '/tháng'), 'Chưa cung cấp');
  assert.equal(formatRentalCost(3500, '/kWh'), '3.500 đ/kWh');
  assert.equal(formatRentalCost(200000), '200.000 đ');
  assert.equal(formatMoney(0), '0 đ');
});
