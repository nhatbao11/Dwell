import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { transpileModule, ModuleKind, ScriptTarget } from 'typescript';

const source = (
  await readFile(
    new URL('../src/features/rentals/data/rental-api.server.ts', import.meta.url),
    'utf8',
  )
).replace("import 'server-only';", '');
const compiled = transpileModule(source, {
  compilerOptions: { module: ModuleKind.ESNext, target: ScriptTarget.ES2022 },
}).outputText;
const { rentalApi, RentalDataError } = await import(
  'data:text/javascript;base64,' + Buffer.from(compiled).toString('base64')
);

test('a refused API connection becomes a recoverable data error, not an empty catalogue', async () => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}/api/v1`;
  await new Promise((resolve) => server.close(resolve));
  const previous = process.env.API_BASE_URL;
  process.env.API_BASE_URL = base;
  try {
    await assert.rejects(
      rentalApi(''),
      (e) => e instanceof RentalDataError && e.code === 'UNAVAILABLE',
    );
  } finally {
    if (previous === undefined) delete process.env.API_BASE_URL;
    else process.env.API_BASE_URL = previous;
  }
});

test('successful empty data remains distinct from HTTP or invalid-response errors', async (t) => {
  let response = Response.json({ success: true, data: [], meta: { total: 0, totalPages: 0 } });
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (_url, options) => {
    calls++;
    assert.equal(options.cache, 'no-store');
    assert.ok(options.signal instanceof AbortSignal);
    return response;
  });
  assert.deepEqual((await rentalApi('')).data, []);
  for (const [value, code] of [
    [new Response('Internal database failure', { status: 503 }), 'UNAVAILABLE'],
    [new Response('', { status: 404 }), 'NOT_FOUND'],
    [new Response('<html>Bad gateway</html>'), 'INVALID_RESPONSE'],
    [Response.json({ success: false, error: { message: 'private' } }), 'INVALID_RESPONSE'],
    [Response.json({ success: true }), 'INVALID_RESPONSE'],
  ]) {
    response = value;
    await assert.rejects(
      rentalApi(''),
      (e) => e instanceof RentalDataError && e.code === code && !e.message.includes('private'),
    );
  }
  assert.equal(calls, 6, 'no automatic retries or fallback requests');
});

test('timeouts are recoverable; unexpected errors and framework control flow propagate', async (t) => {
  let cause = new DOMException('Timed out', 'TimeoutError');
  t.mock.method(globalThis, 'fetch', async () => {
    throw cause;
  });
  await assert.rejects(
    rentalApi(''),
    (e) => e instanceof RentalDataError && e.code === 'UNAVAILABLE',
  );
  cause = new Error('framework control flow');
  await assert.rejects(rentalApi(''), (e) => e === cause);
});
