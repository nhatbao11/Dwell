import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { transpileModule, ModuleKind, ScriptTarget } from 'typescript';
import { NextRequest } from 'next/server.js';

// Execute the real transport with a local upstream; credentials/DB are never used.
const source = (
  await readFile(new URL('../src/lib/auth-proxy.ts', import.meta.url), 'utf8')
).replace("'next/server'", JSON.stringify(import.meta.resolve('next/server.js')));
const compiled = transpileModule(source, {
  compilerOptions: { module: ModuleKind.ESNext, target: ScriptTarget.ES2022 },
}).outputText;
const { handleAccess, handleAuth } = await import(
  'data:text/javascript;base64,' + Buffer.from(compiled).toString('base64')
);

test('admin proxy forwards once, rotates only on 401, and never prefetches /me', async () => {
  const calls = [];
  const server = createServer((req, res) => {
    calls.push(req.url);
    res.setHeader('Content-Type', 'application/json');
    if (req.url === '/api/v1/auth/refresh') {
      res.end(
        JSON.stringify({
          success: true,
          data: {
            accessToken: 'fresh',
            refreshToken: 'rotated',
            expiresIn: 900,
            refreshExpiresAt: new Date(Date.now() + 86400000).toISOString(),
          },
        }),
      );
    } else if (req.headers.authorization === 'Bearer expired') {
      res.statusCode = 401;
      res.end(
        JSON.stringify({ success: false, error: { code: 'UNAUTHORIZED', message: 'expired' } }),
      );
    } else if (req.headers.authorization === 'Bearer forbidden') {
      res.statusCode = 403;
      res.end(
        JSON.stringify({ success: false, error: { code: 'FORBIDDEN', message: 'forbidden' } }),
      );
    } else res.end(JSON.stringify({ success: true, data: [] }));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const previous = process.env.API_BASE_URL;
  process.env.API_BASE_URL = `http://127.0.0.1:${server.address().port}/api/v1`;
  const request = (token) =>
    new NextRequest('http://localhost/api/auth/access/users', {
      headers: { 'X-Dwell-Auth': '1', Cookie: `dwell_access=${token}; dwell_refresh=refresh` },
    });
  try {
    assert.equal((await handleAccess(request('valid'), [])).status, 200);
    assert.deepEqual(calls.splice(0), ['/api/v1/admin/users']);
    const rotated = await handleAccess(request('expired'), []);
    assert.equal(rotated.status, 200);
    assert.ok(rotated.headers.get('set-cookie').includes('dwell_access=fresh'));
    assert.deepEqual(calls.splice(0), [
      '/api/v1/admin/users',
      '/api/v1/auth/refresh',
      '/api/v1/admin/users',
    ]);
    assert.equal((await handleAccess(request('forbidden'), [])).status, 403);
    assert.deepEqual(calls, ['/api/v1/admin/users']);
  } finally {
    if (previous === undefined) delete process.env.API_BASE_URL;
    else process.env.API_BASE_URL = previous;
    await new Promise((resolve) => server.close(resolve));
  }
});

test('password recovery transport preserves accepted response and clears cookies only on successful reset', async () => {
  const calls = [];
  const server = createServer((req, res) => {
    calls.push(req.url);
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        success: true,
        data: req.url.endsWith('forgot-password')
          ? { message: 'Generic recovery instructions' }
          : { reset: true },
      }),
    );
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const previous = process.env.API_BASE_URL;
  process.env.API_BASE_URL = `http://127.0.0.1:${server.address().port}/api/v1`;
  const request = (action, origin = 'http://localhost') =>
    new NextRequest(`http://localhost/api/auth/${action}`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Dwell-Auth': '1' },
      body: JSON.stringify(
        action === 'forgot-password'
          ? { email: 'person@example.com' }
          : { token: 'a'.repeat(43), password: 'A new password 2026' },
      ),
    });
  try {
    assert.equal(
      (await handleAuth(request('forgot-password', 'https://evil.example'), 'forgot-password'))
        .status,
      403,
    );
    assert.equal(calls.length, 0);
    const accepted = await handleAuth(request('forgot-password'), 'forgot-password');
    assert.equal(accepted.status, 202);
    assert.equal(accepted.headers.get('set-cookie'), null);
    assert.deepEqual(await accepted.json(), {
      success: true,
      data: { message: 'Generic recovery instructions' },
    });
    const reset = await handleAuth(request('reset-password'), 'reset-password');
    assert.equal(reset.status, 200);
    assert.match(reset.headers.get('set-cookie'), /dwell_access=;/);
    assert.match(reset.headers.get('set-cookie'), /dwell_refresh=;/);
    assert.deepEqual(calls, ['/api/v1/auth/forgot-password', '/api/v1/auth/reset-password']);
  } finally {
    if (previous === undefined) delete process.env.API_BASE_URL;
    else process.env.API_BASE_URL = previous;
    await new Promise((resolve) => server.close(resolve));
  }
});
