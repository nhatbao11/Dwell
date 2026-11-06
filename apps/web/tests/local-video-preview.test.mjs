import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { transpileModule, ModuleKind, JsxEmit } from 'typescript';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const require = createRequire(import.meta.url);
const source = await readFile(
  new URL('../src/features/landlord/wizard/LocalVideoPreview.tsx', import.meta.url),
  'utf8',
);
const compiled = transpileModule(source, {
  compilerOptions: { module: ModuleKind.ESNext, jsx: JsxEmit.ReactJSX },
})
  .outputText.replace(
    /from ['"]\.\.\/local-video-transcode['"]/g,
    `from ${JSON.stringify(new URL('../src/features/landlord/local-video-transcode.ts', import.meta.url).href)}`,
  )
  .replace(
    /from ['"]\.\.\/video-validation['"]/g,
    `from ${JSON.stringify(new URL('../src/features/landlord/video-validation.ts', import.meta.url).href)}`,
  )
  .replace(
    /from ['"](react(?:\/jsx-runtime)?)['"]/g,
    (_match, name) => `from ${JSON.stringify(pathToFileURL(require.resolve(name)).href)}`,
  );
const { LocalVideoPreview } = await import(
  'data:text/javascript;base64,' + Buffer.from(compiled).toString('base64')
);

test('selected local videos expose native play controls without metadata, autoplay or an upload request', (t) => {
  t.mock.method(globalThis, 'fetch', () => {
    throw new Error('Local preview must not upload');
  });
  const markup = renderToStaticMarkup(createElement(LocalVideoPreview, { src: 'blob:local-file' }));
  assert.match(markup, /<video\b/);
  assert.match(markup, /src="blob:local-file"/);
  assert.match(markup, /controls=""/);
  assert.match(markup, /playsInline=""/);
  assert.match(markup, /preload="metadata"/);
  assert.doesNotMatch(markup, /autoplay/i);
  assert.equal(globalThis.fetch.mock.callCount(), 0);
});
