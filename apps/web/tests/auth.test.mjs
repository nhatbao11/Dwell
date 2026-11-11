import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateAuthForm, normalizePhone } from '../src/features/auth/utils/validation.ts';
import {
  toWebSession,
  safeDestination,
  workspaceRoleForPath,
  roleSettings,
} from '../src/lib/auth-navigation.ts';

const user = {
  id: 'account-1',
  fullName: 'Bảo',
  email: 'bao@example.com',
  phone: '0912345678',
  roles: ['TENANT'],
  createdAt: '2026-11-04T00:00:00Z',
  emailVerifiedAt: null,
  phoneVerifiedAt: null,
};
const form = {
  fullName: 'Bảo',
  email: user.email,
  identifier: user.email,
  phone: '0912 345 678',
  password: 'A long password 2026',
  confirmPassword: 'A long password 2026',
  consent: true,
  role: 'TENANT',
};

test('web registration follows backend password policy and normalizes Vietnamese phones', () => {
  assert.deepEqual(validateAuthForm(form, 'register'), {});
  assert.ok(validateAuthForm({ ...form, password: '12345678901234' }, 'register').password);
  assert.equal(normalizePhone('+84 912 345 678'), '0912345678');
  assert.equal(normalizePhone('0912 345 678'), '0912345678');
});
test('login accepts only email and never trims passwords', () => {
  assert.ok(validateAuthForm({ ...form, identifier: '0912345678' }, 'login').identifier);
  assert.deepEqual(validateAuthForm({ ...form, password: ' ' }, 'login'), {});
});
test('preferred workspace cannot grant a role missing from the backend account', () => {
  const session = toWebSession(user, 'ADMIN');
  assert.equal(session.role, 'TENANT');
  assert.deepEqual(session.roles, ['TENANT']);
  assert.equal(session.sample, false);
  assert.equal(
    toWebSession({ ...user, roles: ['TENANT', 'LANDLORD'] }, 'LANDLORD').role,
    'LANDLORD',
  );
});
test('accounts without roles stay in the common account space', () => {
  const session = toWebSession({ ...user, roles: [] });
  assert.equal(session.role, undefined);
  assert.deepEqual(session.roles, []);
  assert.equal(safeDestination(null, session), '/settings');
  assert.equal(safeDestination('/settings', session), '/settings');
  assert.equal(safeDestination('/account', session), '/settings');
  assert.equal(safeDestination('/landlord', session), '/settings');
  assert.equal(roleSettings(undefined), '/settings');
  assert.equal(roleSettings('TENANT'), '/account/settings');
  assert.equal(roleSettings('LANDLORD'), '/landlord/settings');
  assert.equal(roleSettings('ADMIN'), '/admin/settings');
  assert.equal(roleSettings('COLLABORATOR'), '/collaborator/settings');
});
test('return navigation rejects external URLs and unauthorized workspaces', () => {
  const session = toWebSession(user);
  for (const next of [
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    '/admin/users',
    '/landlord',
    '/collaborator',
  ])
    assert.equal(safeDestination(next, session), '/account');
  assert.equal(safeDestination('/saved?sort=new', session), '/saved?sort=new');
  assert.equal(safeDestination('/search?district=1', session), '/search?district=1');
});

test('multi-role accounts have deterministic navigation priority while explicit choices remain intact', () => {
  const roles = ['TENANT', 'LANDLORD', 'COLLABORATOR', 'ADMIN'];
  const session = toWebSession({ ...user, roles });
  assert.equal(session.role, 'ADMIN');
  assert.deepEqual(session.roles, ['ADMIN', 'COLLABORATOR', 'LANDLORD', 'TENANT']);
  assert.deepEqual(roles, ['TENANT', 'LANDLORD', 'COLLABORATOR', 'ADMIN']);
  assert.equal(safeDestination(null, session), '/admin/users');
  assert.equal(toWebSession({ ...user, roles }, 'TENANT').role, 'TENANT');
  assert.equal(toWebSession({ ...user, roles: ['TENANT', 'COLLABORATOR'] }).role, 'COLLABORATOR');
  assert.equal(toWebSession({ ...user, roles: ['TENANT', 'LANDLORD'] }).role, 'LANDLORD');
  assert.equal(toWebSession(user, 'ADMIN').role, 'TENANT');
  assert.equal(
    safeDestination('/account', toWebSession({ ...user, roles: ['ADMIN'] })),
    '/admin/users',
  );
});

test('an explicit internal destination selects its own workspace and rejects external lookalikes', () => {
  assert.equal(workspaceRoleForPath('/account/search?radius=5'), 'TENANT');
  assert.equal(workspaceRoleForPath('/admin/users'), 'ADMIN');
  for (const path of [
    'https://evil.example/admin',
    '//evil.example/admin',
    '/administrator',
    '/search',
    '/\\evil.example/admin',
  ])
    assert.equal(workspaceRoleForPath(path), undefined);
});

async function loadIsolatedAuthSession() {
  const { randomUUID } = await import('node:crypto');
  const { readFile } = await import('node:fs/promises');
  const { transpileModule, ModuleKind, ScriptTarget } = await import('typescript');
  let source = await readFile(new URL('../src/lib/auth-session.ts', import.meta.url), 'utf8');
  source = source
    .replace("'react'", JSON.stringify(import.meta.resolve('react')))
    .replace(
      './short-lived-cache',
      new URL('../src/lib/short-lived-cache.ts', import.meta.url).href,
    )
    .replaceAll(
      './auth-navigation',
      new URL('../src/lib/auth-navigation.ts', import.meta.url).href,
    );
  const compiled =
    transpileModule(source, {
      compilerOptions: { module: ModuleKind.ESNext, target: ScriptTarget.ES2022 },
    }).outputText + `\n// instance:${randomUUID()}`;
  return import('data:text/javascript;base64,' + Buffer.from(compiled).toString('base64'));
}

test('parallel accessRequest GETs run concurrently, cache with AbortSignal, deduplicate 401 refresh under frozen clock, and coordinate across tabs', async () => {
  const tab1 = await loadIsolatedAuthSession();
  const tab2 = await loadIsolatedAuthSession();

  const originalFetch = globalThis.fetch;
  const originalBroadcastChannel = globalThis.BroadcastChannel;
  const originalLocks = globalThis.navigator?.locks;
  const originalDateNow = Date.now;

  // Simulate shared Web Lock ('dwell-auth-session') and BroadcastChannel across tab1 & tab2
  let lockChain = Promise.resolve();
  const mockLocks = {
    request(_name, callback) {
      const next = lockChain.then(
        () => callback(),
        () => callback(),
      );
      lockChain = next.catch(() => undefined);
      return next;
    },
  };
  Object.defineProperty(globalThis.navigator, 'locks', {
    value: mockLocks,
    configurable: true,
  });

  class MockBroadcastChannel {
    constructor(name) {
      this.name = name;
    }
    postMessage(msg) {
      tab1.handleAuthBroadcast(msg);
      tab2.handleAuthBroadcast(msg);
    }
    close() {}
  }
  globalThis.BroadcastChannel = MockBroadcastChannel;

  let expired = false;
  let sessionCalls = 0;
  let listCalls = 0;
  let summaryCalls = 0;
  let activeGets = 0;
  let maxConcurrentGets = 0;

  globalThis.fetch = async (url, init) => {
    const path = String(url);
    if (path === '/api/auth/session') {
      sessionCalls++;
      expired = false;
      return new Response(
        JSON.stringify({
          success: true,
          data: { ...user, roles: ['ADMIN'] },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    if (path.startsWith('/api/auth/access/users')) {
      assert.equal(init?.headers?.['X-Dwell-Refresh'], '0');
      activeGets++;
      maxConcurrentGets = Math.max(maxConcurrentGets, activeGets);
      await new Promise((r) => setTimeout(r, 20));
      activeGets--;
      if (expired) {
        return new Response(
          JSON.stringify({ success: false, error: { code: 'ACCESS_EXPIRED', message: 'expired' } }),
          { status: 401, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (path.endsWith('/summary')) summaryCalls++;
      else listCalls++;
      return new Response(JSON.stringify({ success: true, data: [{ id: 'u1' }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    throw new Error(`Unexpected URL: ${path}`);
  };

  try {
    // Freeze Date.now() to prove refresh coordination does not depend on wall-clock advancement
    Date.now = () => 1_700_000_000_000;

    await tab1.refreshSession();
    await tab2.refreshSession();
    assert.equal(sessionCalls, 2);

    // 1. Two independent GETs (with AbortSignal on list) run in parallel and populate cache.
    const c1 = new AbortController();
    await Promise.all([
      tab1.accessRequest('?page=1', 'GET', undefined, { signal: c1.signal }),
      tab1.accessRequest('/summary'),
    ]);
    assert.equal(maxConcurrentGets, 2, 'GET requests must execute in parallel');
    assert.equal(listCalls, 1);
    assert.equal(summaryCalls, 1);

    // 2. Repeated GET with a new AbortSignal hits the cache without a second network request.
    const c2 = new AbortController();
    await tab1.accessRequest('?page=1', 'GET', undefined, { signal: c2.signal });
    assert.equal(listCalls, 1, 'GET with AbortSignal must still hit cache');

    // 3. Periodic refreshSession with unchanged identity/roles preserves accessCache.
    await tab1.refreshSession();
    await tab1.accessRequest('/summary');
    assert.equal(summaryCalls, 1, 'unchanged session refresh must keep cached GET');

    // 4. Cross-tab access-invalidated broadcast clears accessCache.
    tab1.handleAuthBroadcast('access-invalidated');
    await tab1.accessRequest('/summary');
    assert.equal(summaryCalls, 2, 'cross-tab mutation broadcast must invalidate cache');

    // 5. Two parallel GETs across Tab 1 and Tab 2 hitting 401 under a frozen clock
    // coordinate via Web Locks + BroadcastChannel to call /api/auth/session only ONCE.
    tab1.invalidateAccessCache();
    tab2.invalidateAccessCache();
    expired = true;
    const beforeRefreshCalls = sessionCalls;
    await Promise.all([tab1.accessRequest('?page=2'), tab2.accessRequest('/summary')]);
    assert.equal(
      sessionCalls - beforeRefreshCalls,
      1,
      'concurrent 401s across two tabs must coordinate a single session refresh',
    );
  } finally {
    Date.now = originalDateNow;
    globalThis.fetch = originalFetch;
    globalThis.BroadcastChannel = originalBroadcastChannel;
    Object.defineProperty(globalThis.navigator, 'locks', {
      value: originalLocks,
      configurable: true,
    });
  }
});

test('in-flight GET started before OR during login is rejected when account switch completes', async () => {
  const sessionMod = await loadIsolatedAuthSession();
  const originalFetch = globalThis.fetch;
  let currentUser = { ...user, id: 'admin-a', roles: ['ADMIN'] };
  let releaseSlowGet;
  let releaseLogin;

  globalThis.fetch = async (url) => {
    const path = String(url);
    if (path === '/api/auth/session') {
      return new Response(JSON.stringify({ success: true, data: currentUser }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (path === '/api/auth/login') {
      if (releaseLogin) {
        await new Promise((resolve) => {
          releaseLogin = resolve;
        });
      }
      return new Response(JSON.stringify({ success: true, data: currentUser }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (path.startsWith('/api/auth/access/users')) {
      const ownerAtRequestStart = currentUser.id;
      await new Promise((resolve) => {
        releaseSlowGet = resolve;
      });
      return new Response(
        JSON.stringify({ success: true, data: [{ owner: ownerAtRequestStart }] }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      );
    }
    throw new Error(`Unexpected URL: ${path}`);
  };

  try {
    await sessionMod.refreshSession();

    // Case 1: GET starts BEFORE login(B) is called
    const slowGetBeforeLogin = sessionMod.accessRequest('?page=1');
    await new Promise((r) => setTimeout(r, 10));

    currentUser = { ...user, id: 'admin-b', email: 'b@example.com', roles: ['ADMIN'] };
    await sessionMod.login({ email: 'b@example.com', password: 'A long password 2026' });

    releaseSlowGet();
    await assert.rejects(
      slowGetBeforeLogin,
      (err) => err.status === 401 && err.code === 'UNAUTHORIZED',
      'stale GET started before login must be rejected after account switch',
    );

    // Case 2: Login(C) starts first; while login(C) is in-flight, GET starts; then login(C) completes
    releaseLogin = () => {};
    currentUser = { ...user, id: 'admin-c', email: 'c@example.com', roles: ['ADMIN'] };
    const loginPromise = sessionMod.login({
      email: 'c@example.com',
      password: 'A long password 2026',
    });
    await new Promise((r) => setTimeout(r, 10));

    const getStartedDuringLogin = sessionMod.accessRequest('?page=2');
    releaseLogin();
    releaseLogin = null;
    await loginPromise;
    if (releaseSlowGet) releaseSlowGet();

    await assert.rejects(
      getStartedDuringLogin,
      (err) => err.status === 401 && err.code === 'UNAUTHORIZED',
      'GET started while login is in-flight must be rejected',
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
