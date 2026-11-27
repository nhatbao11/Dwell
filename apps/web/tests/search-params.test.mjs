import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { transpileModule, ModuleKind, ScriptTarget } from 'typescript';

const propertyTypeModule =
  'data:text/javascript,' +
  encodeURIComponent(
    'export const PropertyType={BOARDING_HOUSE:"BOARDING_HOUSE",MINI_APARTMENT:"MINI_APARTMENT",APARTMENT:"APARTMENT",VILLA:"VILLA",MANSION:"MANSION",COMMERCIAL_SPACE:"COMMERCIAL_SPACE"};',
  );
const searchOptionsSource = await readFile(
  new URL('../src/features/rentals/config/search-options.ts', import.meta.url),
  'utf8',
);
const searchOptionsDataUrl =
  'data:text/javascript;base64,' +
  Buffer.from(
    transpileModule(
      searchOptionsSource.replace(
        "from '@dwell/types'",
        `from ${JSON.stringify(propertyTypeModule)}`,
      ),
      { compilerOptions: { module: ModuleKind.ESNext, target: ScriptTarget.ES2022 } },
    ).outputText,
  ).toString('base64');
const formatSource = await readFile(new URL('../src/lib/format.ts', import.meta.url), 'utf8');
const formatDataUrl =
  'data:text/javascript;base64,' +
  Buffer.from(
    transpileModule(formatSource, {
      compilerOptions: { module: ModuleKind.ESNext, target: ScriptTarget.ES2022 },
    }).outputText,
  ).toString('base64');
const source = await readFile(
  new URL('../src/features/rentals/utils/search-params.ts', import.meta.url),
  'utf8',
);
const compiled = transpileModule(
  source
    .replace("from '@dwell/types'", `from ${JSON.stringify(propertyTypeModule)}`)
    .replace("from '@/lib/format'", `from ${JSON.stringify(formatDataUrl)}`)
    .replace("from '../config/search-options'", `from ${JSON.stringify(searchOptionsDataUrl)}`),
  { compilerOptions: { module: ModuleKind.ESNext, target: ScriptTarget.ES2022 } },
).outputText;
const moduleUrl = 'data:text/javascript;base64,' + Buffer.from(compiled).toString('base64');
const { parseRentalSearchParams, rentalSearchHref, getRentalFilterChips, getSelectedRentalTypes } =
  await import(moduleUrl);

test('multi-value filters survive URL serialization and parsing', () => {
  const query = parseRentalSearchParams({
    types: ['Phòng trọ', 'Studio'],
    amenities: ['wifi', 'elevator'],
  });
  const href = rentalSearchHref(query);
  const params = new URL(href, 'http://localhost').searchParams;

  assert.deepEqual(params.getAll('types'), ['Phòng trọ', 'Studio']);
  assert.deepEqual(params.getAll('amenities'), ['elevator', 'wifi']);
  assert.deepEqual(
    parseRentalSearchParams({
      types: params.getAll('types'),
      amenities: params.getAll('amenities'),
    }).types,
    ['Phòng trọ', 'Studio'],
  );
});

test('invalid multi-value filters are removed instead of broadening the allowlist', () => {
  const query = parseRentalSearchParams({
    types: ['Phòng trọ', 'unknown'],
    amenities: ['wifi', 'unknown'],
  });
  assert.deepEqual(query.types, ['Phòng trọ']);
  assert.deepEqual(query.amenities, ['wifi']);
});

test('duplicate type parameters produce one chip that clears all matching filters', () => {
  const query = parseRentalSearchParams({
    propertyType: 'BOARDING_HOUSE',
    typeLabel: 'Phòng trọ',
    types: ['Phòng trọ', 'Studio'],
    minPrice: '3000000',
    page: '2',
  });
  const chips = getRentalFilterChips(query);
  const matching = chips.filter((chip) => chip.label === 'Phòng trọ');
  assert.equal(matching.length, 1);
  assert.equal(new Set(chips.map((chip) => chip.key)).size, chips.length);
  const params = new URL(matching[0].href, 'http://localhost').searchParams;
  assert.equal(params.has('propertyType'), false);
  assert.equal(params.has('typeLabel'), false);
  assert.deepEqual(params.getAll('types'), ['Studio']);
  assert.equal(params.get('minPrice'), '3000000');
  assert.equal(params.has('page'), false);
});

test('chips for distinct fields keep unique keys even when labels match', () => {
  const query = parseRentalSearchParams({ province: 'Phòng trọ', typeLabel: 'Phòng trọ' });
  const chips = getRentalFilterChips(query);
  assert.equal(chips.length, 2);
  assert.equal(new Set(chips.map((chip) => chip.key)).size, 2);
});

test('listing code / keyword query q is preserved in URL and filter chips', () => {
  const query = parseRentalSearchParams({ q: '  LST001  ' });
  assert.equal(query.q, 'LST001');
  const href = rentalSearchHref(query);
  assert.equal(href, '/search?q=LST001');
  const chips = getRentalFilterChips(query);
  assert.equal(chips.length, 1);
  assert.equal(chips[0].label, 'Mã/Từ khóa: LST001');
  assert.equal(chips[0].href, '/search');
});

test('villa and mansion filters preserve distinct type labels and legacy property links', () => {
  const query = parseRentalSearchParams({ types: ['Villa', 'Biệt thự'] });
  assert.deepEqual(query.types, ['Biệt thự', 'Villa']);
  const roundTrip = parseRentalSearchParams({
    types: new URL(rentalSearchHref(query), 'https://dwell.test').searchParams.getAll('types'),
  });
  assert.deepEqual(roundTrip.types, query.types);
  for (const [propertyType, label] of [
    ['VILLA', 'Villa'],
    ['MANSION', 'Biệt thự'],
  ]) {
    assert.deepEqual(getSelectedRentalTypes(parseRentalSearchParams({ propertyType })), [label]);
  }
});
