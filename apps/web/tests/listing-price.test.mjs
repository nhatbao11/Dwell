import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isValidRentalPrice, rentalPriceAmount } from '@dwell/types';
import { createDraft, validateStep } from '../src/features/landlord/wizard/model.ts';
import { formatDraftPrice, formatListingPrice } from '../src/lib/format.ts';
import { fixedMonthlyCost } from '../src/features/rentals/utils/costs.ts';

test('rent accepts a monthly amount or a price note while rejecting empty and invalid numeric prices', () => {
  for (const rent of ['3500000', 'Thương lượng', 'Liên hệ', 'Giá thỏa thuận']) {
    assert.equal(isValidRentalPrice(rent), true);
    assert.equal(validateStep(4, { ...createDraft(), rent }, [], null).rent, undefined);
  }
  for (const rent of ['', '0', '-1', '1.5', '100000000001', 'x'.repeat(101)]) {
    assert.equal(isValidRentalPrice(rent), false, rent);
    assert.ok(validateStep(4, { ...createDraft(), rent }, [], null).rent);
  }
});

test('negotiable price keeps its label and never becomes a zero-valued rent or total', () => {
  assert.equal(rentalPriceAmount('Thương lượng'), null);
  assert.equal(formatDraftPrice('Thương lượng'), 'Thương lượng');
  assert.equal(formatDraftPrice('3500000'), '3.500.000 đ');
  assert.equal(formatListingPrice({ basePriceMonthly: null, priceLabel: 'Liên hệ' }), 'Liên hệ');
  assert.equal(fixedMonthlyCost({ basePriceMonthly: null, fees: [] }), null);
});
