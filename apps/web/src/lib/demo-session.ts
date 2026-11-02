'use client';
import { useSyncExternalStore } from 'react';
import { UserRole } from '@dwell/types';
export type DemoRole = UserRole.TENANT | UserRole.LANDLORD;
export interface DemoSession {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: DemoRole;
  sample: boolean;
}
const key = 'dwell:demo:session:v1';
const event = 'dwell:demo:session';
let memory = '';
let hasMemory = false;
let signingOut = false;
function subscribe(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(event, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(event, callback);
  };
}
function snapshot() {
  if (hasMemory) return memory;
  try {
    return sessionStorage.getItem(key) || memory;
  } catch {
    return memory;
  }
}
function read(raw: string): DemoSession | null {
  try {
    const s = JSON.parse(raw);
    return s &&
      typeof s.id === 'string' &&
      typeof s.name === 'string' &&
      typeof s.email === 'string' &&
      typeof s.phone === 'string' &&
      (s.role === UserRole.TENANT || s.role === UserRole.LANDLORD)
      ? s
      : null;
  } catch {
    return null;
  }
}
function write(session: DemoSession | null) {
  hasMemory = true;
  memory = session ? JSON.stringify(session) : '';
  try {
    if (session) sessionStorage.setItem(key, memory);
    else sessionStorage.removeItem(key);
  } catch {
    /* Keep an in-memory session when storage is disabled. */
  }
  window.dispatchEvent(new Event(event));
}
export function useDemoSession() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => '');
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return { session: read(raw), ready };
}
export function initials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(-2)
      .map((v) => v[0])
      .join('')
      .toUpperCase() || 'DW'
  );
}
export function roleHome(role: DemoRole) {
  return role === UserRole.LANDLORD ? '/landlord' : '/account';
}
export function safeDemoDestination(next: string | null, role: DemoRole) {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\'))
    return roleHome(role);
  const path = next.split('?')[0];
  const tenant = path === '/saved' || path === '/account' || path.startsWith('/account/');
  const owner = path === '/landlord' || path.startsWith('/landlord/');
  if (
    (tenant && role === UserRole.TENANT) ||
    (owner && role === UserRole.LANDLORD) ||
    path === '/search' ||
    /^\/rooms\/[a-z0-9-]+$/i.test(path)
  )
    return next;
  return roleHome(role);
}
/** Frontend simulation only: no credentials, JWT, cookie, or authorization. */
export function startDemoSession(input: {
  identifier: string;
  name?: string;
  phone?: string;
  email?: string;
  role: DemoRole;
  sample?: boolean;
}) {
  const identifier = input.identifier.trim().toLowerCase();
  let previous: Partial<DemoSession> = {};
  try {
    const value = JSON.parse(localStorage.getItem(`dwell:demo:profile:${identifier}`) || 'null');
    if (value && typeof value.name === 'string') previous = value;
  } catch {}
  const session: DemoSession = {
    id: previous.id || identifier,
    name:
      input.name ||
      previous.name ||
      (input.role === UserRole.LANDLORD ? 'Nguyễn Văn H.' : 'Trần Thu Hà'),
    email: input.email || previous.email || (identifier.includes('@') ? identifier : ''),
    phone: input.phone || previous.phone || (!identifier.includes('@') ? identifier : ''),
    role: input.role,
    sample: input.sample ?? previous.sample ?? false,
  };
  try {
    for (const alias of new Set(
      [identifier, session.id, session.email, session.phone].filter(Boolean),
    ))
      localStorage.setItem(`dwell:demo:profile:${alias}`, JSON.stringify(session));
  } catch {}
  write(session);
  return session;
}
export function switchDemoRole(role: DemoRole) {
  const session = read(snapshot());
  if (session) write({ ...session, role });
}
export function updateDemoProfile(name: string) {
  const session = read(snapshot());
  if (!session) return;
  const next = { ...session, name };
  write(next);
  try {
    for (const alias of new Set([session.id, session.email, session.phone].filter(Boolean)))
      localStorage.setItem(`dwell:demo:profile:${alias}`, JSON.stringify(next));
  } catch {}
}
export function endDemoSession() {
  signingOut = true;
  write(null);
}

export function isDemoSigningOut() {
  return signingOut;
}
export function completeDemoLogout() {
  signingOut = false;
}
