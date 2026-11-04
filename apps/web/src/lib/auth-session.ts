'use client';
import { useSyncExternalStore } from 'react';
import { ShortLivedCache } from './short-lived-cache';
const accessCache = new ShortLivedCache();
export function invalidateAccessCache() {
  accessCache.clear();
}
function invalidateAccessAcrossTabs() {
  invalidateAccessCache();
  broadcast();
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
} from '@dwell/types';
import { toWebSession, type WebSession, type WorkspaceRole } from './auth-navigation';
export { initials, roleHome, safeDestination } from './auth-navigation';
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
let operations: Promise<unknown> = Promise.resolve();
function broadcast() {
  if (typeof BroadcastChannel !== 'undefined') {
    const channel = new BroadcastChannel('dwell-auth');
    channel.postMessage('changed');
    channel.close();
  }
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
export async function refreshSession() {
  invalidateAccessCache();
  if (inFlight) return inFlight;
  inFlight = exclusive(async () => {
    try {
      const user = await request<AuthUser>('session');
      emit({ session: toWebSession(user, preference(user.id)), ready: true, error: null });
    } catch (error) {
      if (error instanceof AuthRequestError && error.status === 401)
        emit({ session: null, ready: true, error: null });
      else
        emit({
          ...state,
          ready: true,
          error: error instanceof Error ? error.message : 'Không tải được phiên đăng nhập.',
        });
    }
  }).finally(() => {
    inFlight = undefined;
  });
  return inFlight;
}
export async function login(input: LoginRequest, preferredRole?: string | null) {
  return exclusive(async () => {
    invalidateAccessCache();
    const user = await request<AuthUser>('login', input);
    const session = toWebSession(user, preferredRole || preference(user.id));
    try {
      sessionStorage.setItem(`dwell:workspace:${session.id}`, session.role);
    } catch {
      /* UI preference only. */
    }
    emit({ session, ready: true, error: null });
    broadcast();
    return session;
  });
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
  invalidateAccessCache();
  signingOut = true;
  try {
    await exclusive(() => request('logout', {}));
    emit({ session: null, ready: true, error: null });
    broadcast();
  } finally {
    signingOut = false;
  }
}
export function isSigningOut() {
  return signingOut;
}

/** Uses the same cross-tab lock as refresh so rotating cookies never race. */
export function accessRequest<T>(
  path = '',
  method: 'GET' | 'PUT' | 'DELETE' | 'PATCH' | 'POST' = 'GET',
  body?: unknown,
): Promise<ApiResponse<T>> {
  if (method !== 'GET') invalidateAccessAcrossTabs();
  const perform = () =>
    exclusive(async () => {
      let res: Response;
      try {
        res = await fetch(`/api/auth/access/users${path}`, {
          method,
          credentials: 'same-origin',
          cache: 'no-store',
          headers: {
            'X-Dwell-Auth': '1',
            ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
          },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        });
      } catch {
        throw new Error('Không kết nối được máy chủ. Vui lòng thử lại.');
      }
      const json: ApiResponse<T> = await res.json();
      if (method !== 'GET') invalidateAccessAcrossTabs();
      if (!res.ok || !json.success) {
        if (res.status === 401 || res.status === 403) invalidateAccessCache();
        if (res.status === 401) emit({ session: null, ready: true, error: null });
        throw new AuthRequestError(
          json.error?.code || 'API_ERROR',
          json.error?.message || 'Không thể hoàn thành yêu cầu.',
          res.status,
        );
      }
      return json;
    });
  // UI cache is scoped to the authenticated account; HTTP responses remain no-store.
  return method === 'GET' && state.session
    ? accessCache.read(`${state.session.id}:${path}`, perform)
    : perform();
}

export function forgotPassword(input: ForgotPasswordRequest) {
  return request<ForgotPasswordResult>('forgot-password', input);
}
export function resetPassword(input: ResetPasswordRequest) {
  return exclusive(async () => {
    const result = await request<ResetPasswordResult>('reset-password', input);
    invalidateAccessCache();
    emit({ session: null, ready: true, error: null });
    broadcast();
    return result;
  });
}
