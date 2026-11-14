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

    // Port-mapped / reverse proxy host header matching origin
    const portMappedReq = new NextRequest('http://127.0.0.1:3000/api/auth/forgot-password', {
      method: 'POST',
      headers: {
        Host: '127.0.0.1:3001',
        Origin: 'http://127.0.0.1:3001',
        'Content-Type': 'application/json',
        'X-Dwell-Auth': '1',
      },
      body: JSON.stringify({ email: 'person@example.com' }),
    });
    const portMappedAccepted = await handleAuth(portMappedReq, 'forgot-password');
    assert.equal(portMappedAccepted.status, 202);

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
    assert.deepEqual(calls, [
      '/api/v1/auth/forgot-password',
      '/api/v1/auth/forgot-password',
      '/api/v1/auth/reset-password',
    ]);
  } finally {
    if (previous === undefined) delete process.env.API_BASE_URL;
    else process.env.API_BASE_URL = previous;
    await new Promise((resolve) => server.close(resolve));
  }
});

test('profile and change-password transport forwards authenticated mutations and rotates expired access cookies', async () => {
  const calls = [];
  const server = createServer((req, res) => {
    calls.push(`${req.method} ${req.url}`);
    res.setHeader('Content-Type', 'application/json');
    if (req.url === '/api/v1/auth/refresh') {
      res.end(
        JSON.stringify({
          success: true,
          data: {
            accessToken: 'fresh-access',
            refreshToken: 'rotated-refresh',
            expiresIn: 900,
            refreshExpiresAt: new Date(Date.now() + 86400000).toISOString(),
          },
        }),
      );
      return;
    }
    if (req.headers.authorization === 'Bearer expired') {
      res.statusCode = 401;
      res.end(
        JSON.stringify({ success: false, error: { code: 'UNAUTHORIZED', message: 'expired' } }),
      );
      return;
    }
    res.end(
      JSON.stringify({
        success: true,
        data:
          req.url === '/api/v1/auth/profile'
            ? {
                id: 'u1',
                fullName: 'Nguyễn Văn Bảo',
                email: 'bao@example.com',
                phone: '0987654321',
                roles: ['TENANT'],
                createdAt: '2026-11-04T00:00:00Z',
              }
            : { changed: true },
      }),
    );
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const previous = process.env.API_BASE_URL;
  process.env.API_BASE_URL = `http://127.0.0.1:${server.address().port}/api/v1`;
  try {
    const profileReq = new NextRequest('http://localhost/api/auth/profile', {
      method: 'PATCH',
      headers: {
        Origin: 'http://localhost',
        'Content-Type': 'application/json',
        'X-Dwell-Auth': '1',
        Cookie: 'dwell_access=expired; dwell_refresh=old-refresh',
      },
      body: JSON.stringify({ fullName: 'Nguyễn Văn Bảo', phone: '0987654321' }),
    });
    const profileRes = await handleAuth(profileReq, 'profile');
    assert.equal(profileRes.status, 200);
    assert.ok(profileRes.headers.get('set-cookie').includes('dwell_access=fresh-access'));
    const profileJson = await profileRes.json();
    assert.equal(profileJson.data.fullName, 'Nguyễn Văn Bảo');
    assert.equal(profileJson.data.phone, '0987654321');

    const pwReq = new NextRequest('http://localhost/api/auth/change-password', {
      method: 'POST',
      headers: {
        Origin: 'http://localhost',
        'Content-Type': 'application/json',
        'X-Dwell-Auth': '1',
        Cookie: 'dwell_access=fresh-access; dwell_refresh=rotated-refresh',
      },
      body: JSON.stringify({
        currentPassword: 'Old password 2026',
        newPassword: 'Brand new password 2026',
      }),
    });
    const pwRes = await handleAuth(pwReq, 'change-password');
    assert.equal(pwRes.status, 200);
    assert.deepEqual(await pwRes.json(), { success: true, data: { changed: true } });
    assert.deepEqual(calls, [
      'PATCH /api/v1/auth/profile',
      'POST /api/v1/auth/refresh',
      'PATCH /api/v1/auth/profile',
      'POST /api/v1/auth/change-password',
    ]);
  } finally {
    if (previous === undefined) delete process.env.API_BASE_URL;
    else process.env.API_BASE_URL = previous;
    await new Promise((resolve) => server.close(resolve));
  }
});

test('session and logout preserve rotated cookies if downstream /me or /logout fails with 503', async () => {
  let failDownstream = true;
  const server = createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json');
    if (req.url === '/api/v1/auth/refresh') {
      res.end(
        JSON.stringify({
          success: true,
          data: {
            accessToken: 'fresh-access',
            refreshToken: 'rotated-refresh',
            expiresIn: 900,
            refreshExpiresAt: new Date(Date.now() + 86400000).toISOString(),
          },
        }),
      );
      return;
    }
    if (req.headers.authorization === 'Bearer expired') {
      res.statusCode = 401;
      res.end(
        JSON.stringify({ success: false, error: { code: 'UNAUTHORIZED', message: 'expired' } }),
      );
      return;
    }
    if (failDownstream) {
      res.statusCode = 503;
      res.end(JSON.stringify({ success: false, error: { code: 'UNAVAILABLE', message: 'down' } }));
      return;
    }
    res.end(
      JSON.stringify({
        success: true,
        data:
          req.url === '/api/v1/auth/me'
            ? {
                id: 'u1',
                fullName: 'Bảo',
                email: 'bao@example.com',
                phone: '0912345678',
                roles: ['ADMIN'],
                createdAt: '2026-11-04T00:00:00Z',
              }
            : { loggedOut: true },
      }),
    );
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const previous = process.env.API_BASE_URL;
  process.env.API_BASE_URL = `http://127.0.0.1:${server.address().port}/api/v1`;
  try {
    const sessionReq = new NextRequest('http://localhost/api/auth/session', {
      headers: { 'X-Dwell-Auth': '1', Cookie: 'dwell_access=expired; dwell_refresh=old-refresh' },
    });
    const failedSession = await handleAuth(sessionReq, 'session');
    assert.equal(failedSession.status, 503);
    const sessionCookies = failedSession.headers.get('set-cookie') || '';
    assert.ok(sessionCookies.includes('dwell_access=fresh-access'));
    assert.ok(sessionCookies.includes('dwell_refresh=rotated-refresh'));

    const logoutReq = new NextRequest('http://localhost/api/auth/logout', {
      method: 'POST',
      headers: {
        Origin: 'http://localhost',
        'X-Dwell-Auth': '1',
        Cookie: 'dwell_access=expired; dwell_refresh=old-refresh',
      },
    });
    const failedLogout = await handleAuth(logoutReq, 'logout');
    assert.equal(failedLogout.status, 503);
    const logoutCookies = failedLogout.headers.get('set-cookie') || '';
    assert.ok(logoutCookies.includes('dwell_access=fresh-access'));
    assert.ok(logoutCookies.includes('dwell_refresh=rotated-refresh'));

    failDownstream = false;
    const okSession = await handleAuth(sessionReq, 'session');
    assert.equal(okSession.status, 200);
  } finally {
    if (previous === undefined) delete process.env.API_BASE_URL;
    else process.env.API_BASE_URL = previous;
    await new Promise((resolve) => server.close(resolve));
  }
});

test('parallel GETs with X-Dwell-Refresh: 0 defer rotation without clearing cookies and forward signed client IP', async () => {
  const calls = [];
  const headersSeen = [];
  const server = createServer((req, res) => {
    calls.push(req.url);
    headersSeen.push(req.headers);
    res.setHeader('Content-Type', 'application/json');
    res.statusCode = 401;
    res.end(
      JSON.stringify({ success: false, error: { code: 'UNAUTHORIZED', message: 'expired' } }),
    );
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const previousUrl = process.env.API_BASE_URL;
  const previousSecret = process.env.PROXY_SHARED_SECRET;
  process.env.API_BASE_URL = `http://127.0.0.1:${server.address().port}/api/v1`;
  process.env.PROXY_SHARED_SECRET = 'test-bff-shared-secret';
  try {
    const deferredReq = new NextRequest('http://localhost/api/auth/access/users', {
      headers: {
        'X-Dwell-Auth': '1',
        'X-Dwell-Refresh': '0',
        'X-Forwarded-For': '203.0.113.42, 10.0.0.1',
        Cookie: 'dwell_access=expired; dwell_refresh=refresh-token',
      },
    });
    const res = await handleAccess(deferredReq, []);
    assert.equal(res.status, 401);
    assert.equal(res.headers.get('set-cookie'), null, 'must not clear cookies when deferring');
    assert.deepEqual(calls, ['/api/v1/admin/users'], 'must not call /auth/refresh inside BFF');
    assert.equal(headersSeen[0]['x-dwell-client-ip'], '203.0.113.42');
    assert.match(headersSeen[0]['x-dwell-proxy-signature'], /^[0-9a-f]{64}$/);
  } finally {
    if (previousUrl === undefined) delete process.env.API_BASE_URL;
    else process.env.API_BASE_URL = previousUrl;
    if (previousSecret === undefined) delete process.env.PROXY_SHARED_SECRET;
    else process.env.PROXY_SHARED_SECRET = previousSecret;
    await new Promise((resolve) => server.close(resolve));
  }
});

test('batch submission proxy allows exactly prepare and complete, preserving accepted status', async () => {
  const paths = [];
  const server = createServer((req, res) => {
    paths.push(req.url);
    res.setHeader('Content-Type', 'application/json');
    res.statusCode = req.url.endsWith('/complete') ? 202 : 200;
    res.end(JSON.stringify({ success: true, data: { state: 'processing' } }));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const previous = process.env.API_BASE_URL;
  process.env.API_BASE_URL = `http://127.0.0.1:${server.address().port}/api/v1`;
  const request = (path) =>
    new NextRequest(`http://localhost/api/auth/access/landlord/listings/${path}`, {
      method: 'POST',
      headers: {
        'X-Dwell-Auth': '1',
        Origin: 'http://localhost',
        'Content-Type': 'application/json',
        Cookie: 'dwell_access=valid',
      },
      body: '{}',
    });
  try {
    assert.equal(
      (await handleAccess(request('submissions'), ['submissions'], 'landlord/listings')).status,
      200,
    );
    assert.equal(
      (
        await handleAccess(
          request('submissions/id/complete'),
          ['submissions', 'id', 'complete'],
          'landlord/listings',
        )
      ).status,
      202,
    );
    assert.equal(
      (
        await handleAccess(
          request('submissions/id/delete'),
          ['submissions', 'id', 'delete'],
          'landlord/listings',
        )
      ).status,
      404,
    );
    assert.deepEqual(paths, [
      '/api/v1/landlord/listings/submissions',
      '/api/v1/landlord/listings/submissions/id/complete',
    ]);
  } finally {
    if (previous === undefined) delete process.env.API_BASE_URL;
    else process.env.API_BASE_URL = previous;
    await new Promise((resolve) => server.close(resolve));
  }
});

test('tenant saved proxy allows only the saved listing API surface', async () => {
  const calls = [];
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      calls.push({ method: req.method, url: req.url, body });
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ success: true, data: [] }));
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const previous = process.env.API_BASE_URL;
  process.env.API_BASE_URL = `http://127.0.0.1:${server.address().port}/api/v1`;
  const access = (path, method = 'GET', body) =>
    new NextRequest(`http://localhost/api/auth/access/tenant/saved/${path}`, {
      method,
      headers: {
        'X-Dwell-Auth': '1',
        Cookie: 'dwell_access=valid',
        ...(method === 'GET'
          ? {}
          : { Origin: 'http://localhost', 'Content-Type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  try {
    assert.equal(
      (await handleAccess(access('listings?limit=20'), ['listings'], 'tenant/saved')).status,
      200,
    );
    const listingId = '123e4567-e89b-42d3-a456-426614174000';
    assert.equal(
      (
        await handleAccess(
          access(`listings/${listingId}`, 'PUT'),
          ['listings', listingId],
          'tenant/saved',
        )
      ).status,
      200,
    );
    assert.equal(
      (
        await handleAccess(
          access(`listings/${listingId}`, 'DELETE'),
          ['listings', listingId],
          'tenant/saved',
        )
      ).status,
      200,
    );
    assert.equal(
      (await handleAccess(access('searches', 'POST', {}), ['searches'], 'tenant/saved')).status,
      404,
    );
    assert.deepEqual(
      calls.map(({ method, url }) => [method, url]),
      [
        ['GET', '/api/v1/tenant/saved/listings?limit=20'],
        ['PUT', `/api/v1/tenant/saved/listings/${listingId}`],
        ['DELETE', `/api/v1/tenant/saved/listings/${listingId}`],
      ],
    );
    assert.equal(calls[1].body, '');
    assert.equal(calls[2].body, '');
  } finally {
    if (previous === undefined) delete process.env.API_BASE_URL;
    else process.env.API_BASE_URL = previous;
    await new Promise((resolve) => server.close(resolve));
  }
});

test('websocket tickets advertise the configured API origin without exposing session tokens', async () => {
  const previousBase = process.env.API_BASE_URL;
  const previousWs = process.env.NEXT_PUBLIC_API_WS_URL;
  const server = createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json');
    const data = req.url.endsWith('/websocket-ticket')
      ? { ticket: 'one-time-ticket', expiresIn: 30 }
      : {
          id: 'user',
          fullName: 'Test',
          email: 'test@example.test',
          phone: '0912345678',
          roles: ['TENANT'],
          createdAt: '2026-01-01T00:00:00Z',
        };
    res.end(JSON.stringify({ success: true, data }));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  process.env.API_BASE_URL = `${origin}/api/v1`;
  delete process.env.NEXT_PUBLIC_API_WS_URL;
  const request = () =>
    new NextRequest('http://localhost/api/auth/websocket-ticket', {
      method: 'POST',
      headers: {
        'X-Dwell-Auth': '1',
        'Content-Type': 'application/json',
        Origin: 'http://localhost',
        Cookie: 'dwell_access=secret-session-token',
      },
      body: '{}',
    });
  try {
    const response = await handleAuth(request(), 'websocket-ticket');
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    const body = await response.json();
    assert.equal(body.data.webSocketUrl, origin);
    assert.equal(body.data.ticket, 'one-time-ticket');
    assert.equal(JSON.stringify(body).includes('secret-session-token'), false);
    process.env.NEXT_PUBLIC_API_WS_URL = 'https://realtime.example.test';
    assert.equal(
      (await (await handleAuth(request(), 'websocket-ticket')).json()).data.webSocketUrl,
      'https://realtime.example.test',
    );
  } finally {
    if (previousBase === undefined) delete process.env.API_BASE_URL;
    else process.env.API_BASE_URL = previousBase;
    if (previousWs === undefined) delete process.env.NEXT_PUBLIC_API_WS_URL;
    else process.env.NEXT_PUBLIC_API_WS_URL = previousWs;
    await new Promise((resolve) => server.close(resolve));
  }
});

test('CTV provisioning proxy forwards only the dedicated Admin creation route', async () => {
  const calls = [];
  const server = createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    calls.push({ path: req.url, method: req.method, input: JSON.parse(raw) });
    res
      .writeHead(201, { 'Content-Type': 'application/json' })
      .end(JSON.stringify({ success: true, data: { id: 'ctv', roles: ['COLLABORATOR'] } }));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const previous = process.env.API_BASE_URL;
  process.env.API_BASE_URL = `http://127.0.0.1:${server.address().port}/api/v1`;
  const input = {
    fullName: 'CTV',
    email: 'ctv@example.test',
    phone: '0912345678',
    password: 'CTV initial password 2026',
    currentPassword: 'Admin current password 2026',
    reason: 'Admin cấp tài khoản CTV',
  };
  const request = () =>
    new NextRequest('http://localhost/api/auth/access/users/collaborators', {
      method: 'POST',
      headers: {
        Origin: 'http://localhost',
        'Content-Type': 'application/json',
        'X-Dwell-Auth': '1',
        Cookie: 'dwell_access=valid',
      },
      body: JSON.stringify(input),
    });
  try {
    const response = await handleAccess(request(), ['collaborators']);
    assert.equal(response.status, 201);
    assert.deepEqual(calls, [{ path: '/api/v1/admin/users/collaborators', method: 'POST', input }]);
    assert.equal((await handleAccess(request(), [])).status, 404);
    assert.equal((await handleAccess(request(), ['collaborators', 'unexpected'])).status, 404);
    assert.equal(calls.length, 1);
  } finally {
    if (previous === undefined) delete process.env.API_BASE_URL;
    else process.env.API_BASE_URL = previous;
    await new Promise((resolve) => server.close(resolve));
  }
});
