import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeListingFees } from '@dwell/types';
import { createDraft, fixedPreview, validateStep } from '../src/features/landlord/wizard/model.ts';

const fee = (patch = {}) => ({
  id: 'electricity',
  name: 'Điện',
  amount: '',
  unit: 'đ/kWh',
  mode: 'USAGE',
  ...patch,
});

test('empty optional amounts and unused extra rows allow continuing from the costs step', () => {
  const fees = [
    fee(),
    fee({ id: 'water', name: 'Nước', mode: 'FIXED', amount: '  ' }),
    fee({ id: 'extra', name: '', mode: 'FIXED' }),
  ];
  const draft = { ...createDraft(), rent: '3000000', fees };
  assert.deepEqual(validateStep(4, draft, [], null), {});
  assert.deepEqual(
    normalizeListingFees(fees).map((f) => [f.name, f.mode, f.amount]),
    [
      ['Điện', 'UNKNOWN', ''],
      ['Nước', 'UNKNOWN', ''],
    ],
  );
  assert.equal(fixedPreview(draft), 3000000);
  assert.equal(fees[0].mode, 'USAGE', 'normalization preserves the editable form state');
});

test('explicit zero stays free; known rates and negotiated fees keep their meaning', () => {
  const normalized = normalizeListingFees([
    fee({ amount: '0' }),
    fee({ id: 'water', name: 'Nước', amount: '25000' }),
    fee({ id: 'internet', name: 'Internet', mode: 'NEGOTIATED' }),
  ]);
  assert.deepEqual(
    normalized.map((f) => [f.mode, f.amount]),
    [
      ['USAGE', '0'],
      ['USAGE', '25000'],
      ['NEGOTIATED', ''],
    ],
  );
});

test('entered fees still require valid nonnegative amounts and a name', () => {
  for (const entry of [
    fee({ amount: '-1' }),
    fee({ amount: 'abc' }),
    fee({ amount: '1000', name: '' }),
  ]) {
    assert.ok(
      validateStep(4, { ...createDraft(), rent: '3000000', fees: [entry] }, [], null)[entry.id],
    );
  }
  assert.ok(validateStep(4, { ...createDraft(), rent: '', fees: [] }, [], null).rent);
});
