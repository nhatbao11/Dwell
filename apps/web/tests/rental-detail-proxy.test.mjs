import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { transpileModule, ModuleKind, ScriptTarget } from 'typescript';
import { NextRequest } from 'next/server.js';

const source = (
  await readFile(new URL('../src/app/api/rentals/[id]/route.ts', import.meta.url), 'utf8')
).replace("'next/server'", JSON.stringify(import.meta.resolve('next/server.js')));
const compiled = transpileModule(source, {
  compilerOptions: { module: ModuleKind.ESNext, target: ScriptTarget.ES2022 },
}).outputText;
const { GET } = await import(
  'data:text/javascript;base64,' + Buffer.from(compiled).toString('base64')
);

test('public detail proxy preserves visibility errors, forwards the exact public address and never forwards account credentials', async () => {
  const id = 'b0000000-0000-4000-8000-000000000001';
  const calls = [];
  let withdrawn = false;
  const server = createServer((req, res) => {
    calls.push(req.url);
    assert.equal(req.headers.cookie, undefined);
    assert.equal(req.headers.authorization, undefined);
    res.setHeader('Content-Type', 'application/json');
    res.statusCode = withdrawn ? 404 : 200;
    res.end(
      JSON.stringify(
        withdrawn
          ? { success: false, error: { code: 'NOT_FOUND', message: 'Không còn công khai' } }
          : {
              success: true,
              data: {
                id,
                property: {
                  addressLine: '123 Đường thử nghiệm',
                  ward: 'Phường Thủ Đức',
                  province: 'Thành phố Hồ Chí Minh',
                },
              },
            },
      ),
    );
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const previous = process.env.API_BASE_URL;
  process.env.API_BASE_URL = `http://127.0.0.1:${server.address().port}/api/v1`;
  const request = () =>
    new NextRequest(`http://localhost/api/rentals/${id}`, {
      headers: { Cookie: 'dwell_access=private', Authorization: 'Bearer private' },
    });
  try {
    const response = await GET(request(), { params: Promise.resolve({ id }) });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal((await response.json()).data.property.addressLine, '123 Đường thử nghiệm');
    assert.deepEqual(calls, [`/api/v1/rentals/${id}`]);
    withdrawn = true;
    const hidden = await GET(request(), { params: Promise.resolve({ id }) });
    assert.equal(hidden.status, 404);
    assert.equal((await hidden.json()).data, undefined);
    const formatted = await GET(request(), { params: Promise.resolve({ id: 'LST001' }) });
    assert.equal(formatted.status, 404);
    const invalid = await GET(request(), { params: Promise.resolve({ id: '../admin/users' }) });
    assert.equal(invalid.status, 404);
    assert.equal(calls.length, 3);
  } finally {
    if (previous === undefined) delete process.env.API_BASE_URL;
    else process.env.API_BASE_URL = previous;
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
});
