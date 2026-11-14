import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  withListingTitleType,
  hasStructuredListingTitle,
  createDraft,
  validateStep,
} from '../src/features/landlord/wizard/model.ts';

test('selected listing type seeds the title and changing type preserves descriptive content', () => {
  assert.equal(withListingTitleType('', 'Phòng trọ'), 'Phòng trọ - ');
  assert.equal(
    withListingTitleType('Phòng trọ - Có gác - Bình Hưng Hòa', 'Studio'),
    'Studio - Có gác - Bình Hưng Hòa',
  );
  assert.equal(withListingTitleType('Studio - ', 'Căn hộ dịch vụ'), 'Căn hộ dịch vụ - ');
  assert.equal(withListingTitleType('Phòng trọ thoáng sáng', 'Studio'), 'Studio - thoáng sáng');
});

test('titles require the selected type and two nonempty sections', () => {
  for (const type of ['Phòng trọ', 'Studio', 'Căn hộ', 'Căn hộ dịch vụ']) {
    assert.equal(hasStructuredListingTitle(`${type} - Có bếp riêng - Bình Hưng Hòa`, type), true);
  }
  for (const title of [
    'Phòng trọ thoáng sáng gần trường',
    'Studio - Có gác - Bình Hưng Hòa',
    'Phòng trọ -  - Bình Hưng Hòa',
    'Phòng trọ - Có gác',
    'Phòng trọ - Có gác - ',
  ]) {
    assert.equal(hasStructuredListingTitle(title, 'Phòng trọ'), false, title);
    const errors = validateStep(2, { ...createDraft(), type: 'Phòng trọ', title }, [], null);
    assert.match(errors.title, /đúng mẫu/);
  }
});
