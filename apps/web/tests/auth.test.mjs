import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateAuthForm, normalizePhone } from '../src/features/auth/utils/validation.ts';
import { toWebSession, safeDestination, workspaceRoleForPath } from '../src/lib/auth-navigation.ts';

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
