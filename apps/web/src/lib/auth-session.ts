'use client';
import { useSyncExternalStore } from 'react';
import { ShortLivedCache } from './short-lived-cache';
const accessCache = new ShortLivedCache();
let authEpoch = 0;
let refreshGeneration = 0;

export function invalidateAccessCache() {
  accessCache.clear();
}
function invalidateAccessAcrossTabs() {
  invalidateAccessCache();
  broadcast('access-invalidated');
}
import type {
  ApiResponse,
  AuthUser,
  LoginRequest,
  RegisterRequest,
  ForgotPasswordRequest,
  ForgotPasswordResult,
  ResetPasswordRequest,
  ResetPasswordResult,
  UpdateProfileRequest,
  ChangePasswordRequest,
  ChangePasswordResult,
} from '@dwell/types';
import { toWebSession, type WebSession, type WorkspaceRole } from './auth-navigation';
export { initials, roleHome, roleSettings, safeDestination, sessionHome } from './auth-navigation';
export type { WebSession, WorkspaceRole } from './auth-navigation';

let state: { session: WebSession | null; ready: boolean; error: string | null } = {
  session: null,
  ready: false,
  error: null,
};
const serverState = state;
const listeners = new Set<() => void>();
let inFlight: Promise<void> | undefined;
let signingOut = false;
let transitioning = 0;
let operations: Promise<unknown> = Promise.resolve();
type AuthBroadcastMessage =
  'changed' | 'session-changed' | 'access-invalidated' | { type: 'token-refreshed' };

function broadcast(message: AuthBroadcastMessage = 'session-changed') {
  if (typeof BroadcastChannel !== 'undefined') {
    const channel = new BroadcastChannel('dwell-auth');
    channel.postMessage(message);
    channel.close();
  }
}
export function handleAuthBroadcast(data: unknown) {
  if (data === 'access-invalidated') {
    invalidateAccessCache();
    return;
  }
  if (data && typeof data === 'object' && (data as { type?: unknown }).type === 'token-refreshed') {
    refreshGeneration++;
    return;
  }
  authEpoch++;
  invalidateAccessCache();
  void refreshSession({ forceClearCache: true });
}
function sameIdentityAndRoles(prev: WebSession | null, next: WebSession): boolean {
  if (!prev || prev.id !== next.id || prev.roles.length !== next.roles.length) return false;
  return prev.roles.every((role, index) => role === next.roles[index]);
}
function emit(next: typeof state) {
  state = next;
  listeners.forEach((listener) => listener());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export function useSession() {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => serverState,
  );
}
export class AuthRequestError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}
async function exclusive<T>(operation: () => Promise<T>): Promise<T> {
  const run = async (): Promise<T> => {
    if (navigator.locks)
      return await navigator.locks.request('dwell-auth-session', async () => await operation());
    return await operation();
  };
  const next = operations.then(run, run);
  operations = next.catch(() => undefined);
  return next;
}

async function request<T>(action: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/auth/${action}`, {
      method: body === undefined ? 'GET' : 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: {
        'X-Dwell-Auth': '1',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new AuthRequestError(
      'NETWORK_ERROR',
      'Không thể kết nối. Vui lòng kiểm tra mạng và thử lại.',
      0,
    );
  }
  let json: ApiResponse<T>;
  try {
    json = await res.json();
  } catch {
    throw new AuthRequestError(
      'INVALID_RESPONSE',
      'Dịch vụ đăng nhập phản hồi không hợp lệ. Vui lòng thử lại.',
      res.status,
    );
  }
  if (!res.ok || !json.success || json.data === undefined)
    throw new AuthRequestError(
      json.error?.code || 'AUTH_ERROR',
      json.error?.message || 'Không thể hoàn thành yêu cầu.',
      res.status,
    );
  return json.data;
}
function preference(id: string) {
  try {
    return sessionStorage.getItem(`dwell:workspace:${id}`);
  } catch {
    return null;
  }
}
async function loadAndApplySession(): Promise<WebSession> {
  try {
    const user = await request<AuthUser>('session');
    const nextSession = toWebSession(user, preference(user.id));
    if (!sameIdentityAndRoles(state.session, nextSession)) {
      if (state.session) authEpoch++;
      invalidateAccessCache();
    }
    refreshGeneration++;
    broadcast({ type: 'token-refreshed' });
    emit({ session: nextSession, ready: true, error: null });
    return nextSession;
  } catch (error) {
    if (error instanceof AuthRequestError && error.status === 401) {
      authEpoch++;
      invalidateAccessCache();
      emit({ session: null, ready: true, error: null });
    }
    throw error;
  }
}
export async function refreshSession(options?: { forceClearCache?: boolean }) {
  if (options?.forceClearCache) invalidateAccessCache();
  if (inFlight) return inFlight;
  inFlight = exclusive(async () => {
    try {
      await loadAndApplySession();
    } catch (error) {
      if (!(error instanceof AuthRequestError && error.status === 401)) {
        emit({
          ...state,
          ready: true,
          error: error instanceof Error ? error.message : 'Không tải được phiên đăng nhập.',
        });
      }
    }
  }).finally(() => {
    inFlight = undefined;
  });
  return inFlight;
}
export async function login(input: LoginRequest, preferredRole?: string | null) {
  authEpoch++;
  invalidateAccessCache();
  transitioning++;
  try {
    return await exclusive(async () => {
      authEpoch++;
      invalidateAccessCache();
      const user = await request<AuthUser>('login', input);
      authEpoch++;
      refreshGeneration++;
      invalidateAccessCache();
      const session = toWebSession(user, preferredRole || preference(user.id));
      try {
        if (session.role) sessionStorage.setItem(`dwell:workspace:${session.id}`, session.role);
      } catch {
        /* UI preference only. */
      }
      emit({ session, ready: true, error: null });
      broadcast('session-changed');
      return session;
    });
  } finally {
    transitioning = Math.max(0, transitioning - 1);
  }
}
export function register(input: RegisterRequest) {
  return request<AuthUser>('register', input);
}
export function switchRole(role: WorkspaceRole): boolean {
  if (!state.session?.roles.includes(role)) return false;
  const session = { ...state.session, role };
  try {
    sessionStorage.setItem(`dwell:workspace:${session.id}`, role);
  } catch {
    /* Preference only; never store credentials. */
  }
  emit({ ...state, session });
  return true;
}
export async function logout() {
  authEpoch++;
  invalidateAccessCache();
  signingOut = true;
  transitioning++;
  try {
    await exclusive(async () => {
      authEpoch++;
      await request('logout', {});
      authEpoch++;
      invalidateAccessCache();
    });
    emit({ session: null, ready: true, error: null });
    broadcast('session-changed');
  } finally {
    signingOut = false;
    transitioning = Math.max(0, transitioning - 1);
  }
}
export function isSigningOut() {
  return signingOut;
}

async function fetchAccessJson<T>(
  path: string,
  method: 'GET' | 'PUT' | 'DELETE' | 'PATCH' | 'POST',
  body?: unknown,
  options?: { deferRefresh?: boolean; signal?: AbortSignal; resource?: string },
): Promise<{ res: Response; json: ApiResponse<T> }> {
  let res: Response;
  try {
    res = await fetch(`/api/auth/access/${options?.resource || 'users'}${path}`, {
      method,
      credentials: 'same-origin',
      cache: 'no-store',
      signal: options?.signal,
      headers: {
        'X-Dwell-Auth': '1',
        ...(options?.deferRefresh ? { 'X-Dwell-Refresh': '0' } : {}),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new Error('Không kết nối được máy chủ. Vui lòng thử lại.');
  }
  let json: ApiResponse<T>;
  try {
    json = await res.json();
  } catch {
    throw new AuthRequestError(
      'INVALID_RESPONSE',
      'Dịch vụ phản hồi không hợp lệ. Vui lòng thử lại.',
      res.status,
    );
  }
  return { res, json };
}

function hasSessionChanged(epochAtStart: number): boolean {
  return authEpoch !== epochAtStart || signingOut || transitioning > 0;
}

function throwSessionChangedError(): never {
  invalidateAccessCache();
  throw new AuthRequestError('UNAUTHORIZED', 'Phiên đăng nhập đã thay đổi. Vui lòng thử lại.', 401);
}

/**
 * Parallel GETs run without holding the lock and set X-Dwell-Refresh: 0 so BFF never
 * rotates concurrently. On 401, a single cross-tab lock coordinates one session refresh.
 */
export function accessRequest<T>(
  path = '',
  method: 'GET' | 'PUT' | 'DELETE' | 'PATCH' | 'POST' = 'GET',
  body?: unknown,
  options?: {
    signal?: AbortSignal;
    cache?: boolean;
    resource?:
      | 'users'
      | 'landlord/listings'
      | 'landlord/media'
      | 'admin/listings'
      | 'admin/services'
      | 'admin/finance'
      | 'communications'
      | 'feedback';
  },
): Promise<ApiResponse<T>> {
  if (method !== 'GET') {
    const epochAtStart = authEpoch;
    invalidateAccessAcrossTabs();
    return exclusive(async () => {
      if (hasSessionChanged(epochAtStart)) throwSessionChangedError();
      const { res, json } = await fetchAccessJson<T>(path, method, body, {
        signal: options?.signal,
        resource: options?.resource,
      });
      invalidateAccessAcrossTabs();
      if (hasSessionChanged(epochAtStart)) throwSessionChangedError();
      if (!res.ok || !json.success) {
        if (res.status === 401 || res.status === 403) invalidateAccessCache();
        if (res.status === 401) {
          authEpoch++;
          emit({ session: null, ready: true, error: null });
        }
        throw new AuthRequestError(
          json.error?.code || 'API_ERROR',
          json.error?.message || 'Không thể hoàn thành yêu cầu.',
          res.status,
        );
      }
      return json;
    });
  }

  const performGet = async (signal?: AbortSignal): Promise<ApiResponse<T>> => {
    const epochAtStart = authEpoch;
    const genAtStart = refreshGeneration;
    if (hasSessionChanged(epochAtStart)) throwSessionChangedError();
    let { res, json } = await fetchAccessJson<T>(path, 'GET', undefined, {
      deferRefresh: true,
      resource: options?.resource,
      signal,
    });
    if (res.status === 401) {
      let refreshedBySelf = false;
      await exclusive(async () => {
        if (hasSessionChanged(epochAtStart)) throwSessionChangedError();
        if (refreshGeneration === genAtStart) {
          refreshedBySelf = true;
          await loadAndApplySession();
        }
      });
      if (hasSessionChanged(epochAtStart)) throwSessionChangedError();
      ({ res, json } = await fetchAccessJson<T>(path, 'GET', undefined, {
        deferRefresh: true,
        resource: options?.resource,
        signal,
      }));
      if (res.status === 401 && !refreshedBySelf) {
        await exclusive(async () => {
          if (hasSessionChanged(epochAtStart)) throwSessionChangedError();
          await loadAndApplySession();
        });
        if (hasSessionChanged(epochAtStart)) throwSessionChangedError();
        ({ res, json } = await fetchAccessJson<T>(path, 'GET', undefined, {
          deferRefresh: true,
          resource: options?.resource,
          signal,
        }));
      }
    }
    if (hasSessionChanged(epochAtStart)) throwSessionChangedError();
    if (!res.ok || !json.success) {
      if (res.status === 401 || res.status === 403) invalidateAccessCache();
      if (res.status === 401 && authEpoch === epochAtStart) {
        authEpoch++;
        emit({ session: null, ready: true, error: null });
      }
      throw new AuthRequestError(
        json.error?.code || 'API_ERROR',
        json.error?.message || 'Không thể hoàn thành yêu cầu.',
        res.status,
      );
    }
    return json;
  };

  // UI cache is scoped to the authenticated account; HTTP responses remain no-store.
  return state.session && transitioning === 0 && !signingOut && options?.cache !== false
    ? accessCache.read(
        `${state.session.id}:${options?.resource || 'users'}:${path}`,
        performGet,
        options?.signal,
      )
    : performGet(options?.signal);
}

export function forgotPassword(input: ForgotPasswordRequest) {
  return request<ForgotPasswordResult>('forgot-password', input);
}
export function resetPassword(input: ResetPasswordRequest) {
  authEpoch++;
  invalidateAccessCache();
  transitioning++;
  return exclusive(async () => {
    authEpoch++;
    const result = await request<ResetPasswordResult>('reset-password', input);
    authEpoch++;
    invalidateAccessCache();
    emit({ session: null, ready: true, error: null });
    broadcast('session-changed');
    return result;
  }).finally(() => {
    transitioning = Math.max(0, transitioning - 1);
  });
}

export function updateProfile(input: UpdateProfileRequest): Promise<WebSession> {
  return exclusive(async () => {
    const user = await request<AuthUser>('profile', input);
    const preferred = state.session?.role || preference(user.id);
    const nextSession = toWebSession(user, preferred);
    emit({ session: nextSession, ready: true, error: null });
    broadcast('session-changed');
    return nextSession;
  });
}

export function changePassword(input: ChangePasswordRequest): Promise<ChangePasswordResult> {
  return exclusive(async () => {
    return await request<ChangePasswordResult>('change-password', input);
  });
}
