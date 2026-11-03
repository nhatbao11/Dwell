import assert from 'node:assert/strict';
import test from 'node:test';
import {
  financeRange,
  summarizeFinance,
  financeBuckets,
} from '../src/features/admin/finance-model.ts';
const snapshot = '2026-11-02T10:35:00+07:00';
const row = (at, extra = {}) => ({
  at,
  payStatus: 'Đã thanh toán',
  verified: 100000,
  refund: 0,
  order: at,
  userId: 'customer',
  ...extra,
});
test('finance periods use Vietnam calendar boundaries and full previous months', () => {
  const range = financeRange(snapshot, '30', '', '');
  assert.equal(new Date(range.start).toISOString(), '2026-10-03T17:00:00.000Z');
  assert.equal(range.end, Date.parse(snapshot));
  const month = financeRange(snapshot, 'month', '', '');
  assert.equal(month.start, Date.parse('2026-11-01T00:00:00+07:00'));
  assert.equal(month.previousStart, Date.parse('2026-10-01T00:00:00+07:00'));
  assert.equal(month.previousEnd, month.start - 1);
});
test('invalid custom ranges cannot produce chart buckets', () => {
  for (const [from, to] of [
    ['', '2026-11-02'],
    ['2026-11-03', '2026-11-02'],
    ['2020-01-01', '2026-11-02'],
  ]) {
    const range = financeRange(snapshot, 'custom', from, to);
    assert.equal(range.valid, false);
    assert.deepEqual(financeBuckets(range, []), []);
  }
});
test('unverified receipts never count as revenue and actual refunds reduce net', () => {
  const range = financeRange(snapshot, 'today', '', '');
  const summary = summarizeFinance(
    [
      row('2026-11-02T00:00:00+07:00', { refund: 20000 }),
      row('2026-11-02T09:00:00+07:00', { payStatus: 'Cần đối soát', verified: 150000 }),
      row('2026-11-01T23:59:59+07:00'),
    ],
    range.start,
    range.end,
  );
  assert.equal(summary.list.length, 2);
  assert.equal(summary.orders, 1);
  assert.equal(summary.gross, 100000);
  assert.equal(summary.refunds, 20000);
  assert.equal(summary.net, 80000);
});
test('daily trend aligns the previous period and hourly view includes midnight', () => {
  const range = financeRange(snapshot, '30', '', '');
  const points = financeBuckets(range, [
    row('2026-10-04T00:00:00+07:00'),
    row('2026-09-04T00:00:00+07:00', { verified: 250000 }),
  ]);
  assert.equal(points.length, 30);
  assert.equal(points[0].label, '04/10');
  assert.equal(points[0].value, 100000);
  assert.equal(points[0].previous, 250000);
  const hours = financeBuckets(financeRange(snapshot, 'today', '', ''), [
    row('2026-11-02T00:00:00+07:00'),
  ]);
  assert.equal(hours.length, 24);
  assert.equal(hours[0].value, 100000);
});
