import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { transpileModule, ModuleKind, ScriptTarget } from 'typescript';

async function moduleUrl(file, dependencies = {}) {
  let source = await readFile(new URL(`../src/${file}`, import.meta.url), 'utf8');
  for (const [specifier, url] of Object.entries(dependencies)) {
    source = source.replaceAll(`from '${specifier}'`, `from ${JSON.stringify(url)}`);
  }
  return (
    'data:text/javascript;base64,' +
    Buffer.from(
      transpileModule(source, {
        compilerOptions: { module: ModuleKind.ESNext, target: ScriptTarget.ES2022 },
      }).outputText,
    ).toString('base64')
  );
}

const typesUrl = await moduleUrl('features/recruitment/types.ts');
const pdfGenUrl = await moduleUrl('features/recruitment/pdf-generator.ts', {
  './types': typesUrl,
});

const {
  createInitialRecruitmentProfile,
  createSampleRecruitmentProfile,
  EDUCATION_OPTIONS,
  SKILL_OPTIONS,
  APPLIED_POSITION_OPTIONS,
} = await import(typesUrl);

const { slugifyVietnamese, buildPdfFilename, assembleJpegPagesIntoPdf } = await import(pdfGenUrl);

test('initial and sample recruitment profiles contain complete fields for Sơ yếu lý lịch & Đơn xin việc', () => {
  const initial = createInitialRecruitmentProfile(new Date('2026-11-22T09:00:00Z'));
  assert.equal(initial.gender, 'Nam');
  assert.equal(initial.ethnicity, 'Kinh');
  assert.equal(initial.nationality, 'Việt Nam');
  assert.equal(initial.familyMembers.length, 2);
  assert.equal(initial.familyMembers[0].relation, 'Bố đẻ');
  assert.equal(initial.familyMembers[1].relation, 'Mẹ đẻ');
  assert.equal(initial.workHistory.length, 1);

  const sample = createSampleRecruitmentProfile(new Date('2026-11-22T09:00:00Z'));
  assert.equal(sample.fullName, 'Nguyễn Văn An');
  assert.equal(sample.idNumber.length, 12);
  assert.ok(EDUCATION_OPTIONS.includes(sample.educationLevel));
  assert.ok(SKILL_OPTIONS.includes(sample.professionalSkill));
  assert.ok(APPLIED_POSITION_OPTIONS.includes(sample.appliedPosition));
  assert.ok(sample.familyMembers.length >= 2);
  assert.ok(sample.workHistory.length >= 2);
});

test('Vietnamese PDF filename slugifier produces clean ASCII filenames for all 3 template modes', () => {
  assert.equal(slugifyVietnamese('Nguyễn Văn Đạt'), 'nguyen-van-dat');
  assert.equal(slugifyVietnamese('   '), 'cong-nhan');

  const profile = createSampleRecruitmentProfile();
  profile.fullName = 'Trần Thị Bích Ngọc';

  assert.equal(
    buildPdfFilename(profile, 'so-yeu-ly-lich'),
    'so-yeu-ly-lich-tran-thi-bich-ngoc.pdf',
  );
  assert.equal(buildPdfFilename(profile, 'don-xin-viec'), 'don-xin-viec-tran-thi-bich-ngoc.pdf');
  assert.equal(buildPdfFilename(profile, 'bo-ho-so'), 'bo-ho-so-xin-viec-tran-thi-bich-ngoc.pdf');
});

test('assembleJpegPagesIntoPdf builds a valid multi-page A4 PDF 1.4 binary', () => {
  const fakeJpeg = new Uint8Array([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0xff, 0xd9,
  ]);
  const pdfBytes = assembleJpegPagesIntoPdf([
    { jpegBytes: fakeJpeg, widthPx: 1654, heightPx: 2339 },
    { jpegBytes: fakeJpeg, widthPx: 1654, heightPx: 2339 },
  ]);

  const text = new TextDecoder('latin1').decode(pdfBytes);
  assert.ok(text.startsWith('%PDF-1.4\n'));
  assert.match(text, /\/Type \/Catalog \/Pages 2 0 R/);
  assert.match(text, /\/Count 2/);
  assert.match(text, /\/MediaBox \[0 0 595\.28 841\.89\]/);
  assert.match(text, /\/Filter \/DCTDecode \/Length 12/);
  assert.match(text, /xref\n0 9\n/);
  assert.ok(text.endsWith('%%EOF\n'));
});
