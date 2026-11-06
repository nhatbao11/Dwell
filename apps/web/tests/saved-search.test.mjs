import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { transpileModule, ModuleKind, ScriptTarget } from 'typescript';

async function importTypeScript(path, replacements = []) {
  let source = await readFile(new URL(path, import.meta.url), 'utf8');
  for (const [from, to] of replacements) source = source.replaceAll(from, to);
  const compiled = transpileModule(source, {
    compilerOptions: { module: ModuleKind.ESNext, target: ScriptTarget.ES2022 },
  }).outputText;
  return import('data:text/javascript;base64,' + Buffer.from(compiled).toString('base64'));
}

const searchParamsUrl = new URL('../src/features/rentals/utils/search-params.ts', import.meta.url)
  .href;
const propertyTypeModule =
  'data:text/javascript,' +
  encodeURIComponent(
    'export const PropertyType={BOARDING_HOUSE:"BOARDING_HOUSE",MINI_APARTMENT:"MINI_APARTMENT",APARTMENT:"APARTMENT"};',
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
const searchParamsSource = await readFile(new URL(searchParamsUrl), 'utf8');
const searchParamsCompiled = transpileModule(
  searchParamsSource
    .replace("from '@dwell/types'", `from ${JSON.stringify(propertyTypeModule)}`)
    .replace("from '@/lib/format'", `from ${JSON.stringify(formatDataUrl)}`)
    .replace("from '../config/search-options'", `from ${JSON.stringify(searchOptionsDataUrl)}`),
  { compilerOptions: { module: ModuleKind.ESNext, target: ScriptTarget.ES2022 } },
).outputText;
const searchParamsDataUrl =
  'data:text/javascript;base64,' + Buffer.from(searchParamsCompiled).toString('base64');
const { savedSearchInput, normalizeSearchHref } = await importTypeScript(
  '../src/features/rentals/utils/saved-search.ts',
  [["from './search-params'", `from ${JSON.stringify(searchParamsDataUrl)}`]],
);

test('saved search uses every supported filter and user-facing labels', () => {
  const input = savedSearchInput(
    '/search?district=Qu%E1%BA%ADn+1&propertyType=APARTMENT&minPrice=3000000&maxPrice=6000000&minArea=25&maxArea=50&furnishing=full&bedrooms=2&availableBy=2026-12-01&amenities=wifi&amenities=elevator',
    'http://localhost',
  );
  assert.equal(input.title, 'Tìm nhà tại Quận 1');
  assert.deepEqual(input.filters, [
    'Quận 1',
    'Căn hộ & căn hộ dịch vụ',
    'Từ 3.000.000 đ',
    'Đến 6.000.000 đ',
    'Tối thiểu 25 m²',
    'Tối đa 50 m²',
    'Đầy đủ',
    'Thang máy',
    'Internet',
    '2 phòng ngủ',
    'Vào ở trước 01/12/2026',
  ]);
  assert.match(input.searchHref, /^\/search\?/);
});

test('normalizeSearchHref sorts search params consistently regardless of input order', () => {
  const urlA = normalizeSearchHref('/search?maxPrice=5000000&district=Qu%E1%BA%ADn+1');
  const urlB = normalizeSearchHref('/search?district=Qu%E1%BA%ADn+1&maxPrice=5000000');
  assert.equal(urlA, urlB);
  assert.equal(urlA, '/search?district=Qu%E1%BA%ADn+1&maxPrice=5000000');
});
