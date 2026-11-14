import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
import { NextRequest, NextResponse } from 'next/server';
import type { ApiResponse, AuthTokens, AuthUser } from '@dwell/types';

const ACCESS_COOKIE = 'dwell_access';
const REFRESH_COOKIE = 'dwell_refresh';
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/api/auth',
};
class AuthProxyError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}
function response(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}
function fail(status: number, code: string, message: string) {
  return response({ success: false, error: { code, message } }, status);
}
function clearCookies(res: NextResponse) {
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE])
    res.cookies.set(name, '', { ...cookieOptions, maxAge: 0 });
}
function setTokens(res: NextResponse, tokens: AuthTokens) {
  res.cookies.set(ACCESS_COOKIE, tokens.accessToken, {
    ...cookieOptions,
    maxAge: tokens.expiresIn,
  });
  res.cookies.set(REFRESH_COOKIE, tokens.refreshToken, {
    ...cookieOptions,
    expires: new Date(tokens.refreshExpiresAt),
  });
}
function pickUser(value: unknown): AuthUser {
  if (!value || typeof value !== 'object')
    throw new AuthProxyError(502, 'INVALID_API_RESPONSE', 'Phản hồi tài khoản không hợp lệ.');
  const user = value as Record<string, unknown>;
  if (
    typeof user.id !== 'string' ||
    typeof user.fullName !== 'string' ||
    typeof user.email !== 'string' ||
    typeof user.phone !== 'string' ||
    !Array.isArray(user.roles) ||
    !user.roles.every((role) => typeof role === 'string') ||
    typeof user.createdAt !== 'string'
  )
    throw new AuthProxyError(502, 'INVALID_API_RESPONSE', 'Phản hồi tài khoản không hợp lệ.');
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    roles: user.roles,
    createdAt: user.createdAt,
    emailVerifiedAt: typeof user.emailVerifiedAt === 'string' ? user.emailVerifiedAt : null,
    phoneVerifiedAt: typeof user.phoneVerifiedAt === 'string' ? user.phoneVerifiedAt : null,
  };
}
function pickTokens(value: unknown): AuthTokens {
  const tokens = value as Partial<AuthTokens> | null;
  if (
    !tokens ||
    typeof tokens.accessToken !== 'string' ||
    typeof tokens.refreshToken !== 'string' ||
    typeof tokens.expiresIn !== 'number' ||
    tokens.expiresIn <= 0 ||
    typeof tokens.refreshExpiresAt !== 'string' ||
    !Number.isFinite(Date.parse(tokens.refreshExpiresAt))
  )
    throw new AuthProxyError(502, 'INVALID_API_RESPONSE', 'Phản hồi đăng nhập không hợp lệ.');
  return {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    expiresIn: tokens.expiresIn,
    tokenType: 'Bearer',
    refreshExpiresAt: tokens.refreshExpiresAt,
  };
}
function forwardedClientHeaders(request?: NextRequest): Record<string, string> {
  const secret = process.env.PROXY_SHARED_SECRET;
  if (!request || !secret) return {};
  const raw =
    request.headers.get('x-real-ip')?.trim() ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    '';
  if (!raw || raw.length > 64 || /[\r\n\s]/.test(raw)) return {};
  const zoneIndex = raw.indexOf('%');
  const bare = zoneIndex === -1 ? raw : raw.slice(0, zoneIndex);
  if (isIP(bare) === 0) return {};
  const signature = createHmac('sha256', secret).update(raw).digest('hex');
  return {
    'X-Dwell-Client-Ip': raw,
    'X-Dwell-Proxy-Signature': signature,
  };
}
async function backend(
  path: string,
  options: {
    body?: unknown;
    access?: string;
    method?: string;
    envelope?: boolean;
    request?: NextRequest;
  } = {},
): Promise<unknown> {
  const base =
    process.env.API_BASE_URL ||
    (process.env.NODE_ENV !== 'production' ? 'http://127.0.0.1:4000/api/v1' : '');
  if (!base)
    throw new AuthProxyError(503, 'API_NOT_CONFIGURED', 'Dịch vụ đăng nhập chưa được cấu hình.');
  let res: Response;
  try {
    res = await fetch(`${base.replace(/\/$/, '')}/${path}`, {
      method: options.method || (options.body === undefined ? 'GET' : 'POST'),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
      headers: {
        ...forwardedClientHeaders(options.request),
        ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(options.access ? { Authorization: `Bearer ${options.access}` } : {}),
      },
      ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
    });
  } catch {
    throw new AuthProxyError(
      503,
      'API_UNAVAILABLE',
      'Không kết nối được dịch vụ đăng nhập. Vui lòng thử lại.',
    );
  }
  let envelope: ApiResponse<unknown>;
  try {
    envelope = await res.json();
  } catch {
    throw new AuthProxyError(
      502,
      'INVALID_API_RESPONSE',
      'Dịch vụ đăng nhập phản hồi không hợp lệ.',
    );
  }
  if (!res.ok || !envelope.success)
    throw new AuthProxyError(
      res.ok ? 502 : res.status,
      envelope.error?.code || 'API_ERROR',
      res.status >= 500 && !path.startsWith('auth/') && envelope.error?.message
        ? envelope.error.message
        : res.status >= 500
          ? 'Dịch vụ đăng nhập tạm thời gián đoạn.'
          : envelope.error?.message || 'Không thể hoàn thành yêu cầu.',
    );
  return options.envelope ? envelope : envelope.data;
}
function upstream(
  path: string,
  options: { body?: unknown; access?: string; method?: string; request?: NextRequest } = {},
) {
  return backend(`auth/${path}`, options);
}
async function authenticated(request: NextRequest, onRotate?: (tokens: AuthTokens) => void) {
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  if (access) {
    try {
      return {
        user: pickUser(await upstream('me', { access, request })),
        access,
        tokens: undefined,
      };
    } catch (error) {
      if (!(error instanceof AuthProxyError) || error.status !== 401) throw error;
    }
  }
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (!refreshToken)
    throw new AuthProxyError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập để tiếp tục.');
  const tokens = pickTokens(await upstream('refresh', { body: { refreshToken }, request }));
  onRotate?.(tokens);
  return {
    user: pickUser(await upstream('me', { access: tokens.accessToken, request })),
    access: tokens.accessToken,
    tokens,
  };
}

function isTrustedOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  if (origin === request.nextUrl.origin) return true;

  try {
    const originUrl = new URL(origin);
    const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
    if (!host) return false;

    const proto =
      request.headers.get('x-forwarded-proto') ||
      request.nextUrl.protocol.replace(':', '') ||
      'http';

    if (originUrl.host === host) {
      return originUrl.protocol === (proto.endsWith(':') ? proto : `${proto}:`);
    }
  } catch {
    return false;
  }
  return false;
}

/** Cookie transport only. Validation, credentials, roles and token rotation stay in Nest. */
export async function handleAuth(
  request: NextRequest,
  action:
    | 'login'
    | 'register'
    | 'session'
    | 'logout'
    | 'forgot-password'
    | 'reset-password'
    | 'websocket-ticket'
    | 'profile'
    | 'change-password',
) {
  // Custom header prevents cross-site form/navigation requests; mutations also check Origin.
  if (
    request.headers.get('x-dwell-auth') !== '1' ||
    request.headers.get('sec-fetch-site') === 'cross-site'
  )
    return fail(403, 'FORBIDDEN', 'Yêu cầu không hợp lệ.');
  if (request.method !== 'GET' && !isTrustedOrigin(request))
    return fail(403, 'FORBIDDEN', 'Nguồn gửi yêu cầu không hợp lệ.');
  let tokens: AuthTokens | undefined;
  try {
    if (['login', 'register', 'forgot-password', 'reset-password'].includes(action)) {
      if (!request.headers.get('content-type')?.startsWith('application/json'))
        return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'Yêu cầu phải sử dụng JSON.');
      let body: unknown;
      try {
        body = await request.json();
      } catch {
        return fail(400, 'VALIDATION_ERROR', 'Dữ liệu gửi lên không hợp lệ.');
      }
      const result = await upstream(action, { body, request });
      if (action === 'forgot-password') return response({ success: true, data: result }, 202);
      if (action === 'reset-password') {
        const res = response({ success: true, data: result });
        clearCookies(res);
        return res;
      }
      if (action === 'register') return response({ success: true, data: pickUser(result) }, 201);
      const issued = pickTokens(result);
      const user = pickUser((result as Record<string, unknown>).user);
      const res = response({ success: true, data: user });
      setTokens(res, issued);
      return res;
    }
    if (action === 'profile' || action === 'change-password') {
      if (!request.headers.get('content-type')?.startsWith('application/json'))
        return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'Yêu cầu phải sử dụng JSON.');
      let body: unknown;
      try {
        body = await request.json();
      } catch {
        return fail(400, 'VALIDATION_ERROR', 'Dữ liệu gửi lên không hợp lệ.');
      }
      const method = action === 'profile' ? 'PATCH' : 'POST';
      let access = request.cookies.get(ACCESS_COOKIE)?.value;
      let result: unknown;
      try {
        if (!access)
          throw new AuthProxyError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập để tiếp tục.');
        result = await upstream(action, { access, body, method, request });
      } catch (error) {
        if (!(error instanceof AuthProxyError) || error.status !== 401) throw error;
        const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
        if (!refreshToken) throw error;
        tokens = pickTokens(await upstream('refresh', { body: { refreshToken }, request }));
        access = tokens.accessToken;
        result = await upstream(action, { access, body, method, request });
      }
      const data = action === 'profile' ? pickUser(result) : result;
      const res = response({ success: true, data });
      if (tokens) setTokens(res, tokens);
      return res;
    }
    if (action === 'session') {
      const current = await authenticated(request, (rotated) => {
        tokens = rotated;
      });
      const res = response({ success: true, data: current.user });
      if (tokens) setTokens(res, tokens);
      return res;
    }
    if (action === 'websocket-ticket') {
      const current = await authenticated(request, (rotated) => {
        tokens = rotated;
      });
      const ticket = await upstream('websocket-ticket', {
        access: current.access,
        body: {},
        request,
      });
      const data = ticket as { ticket: string; expiresIn: number };
      const webSocketUrl =
        process.env.NEXT_PUBLIC_API_WS_URL ||
        new URL(process.env.API_BASE_URL || 'http://127.0.0.1:4000/api/v1').origin;
      const res = response({ success: true, data: { ...data, webSocketUrl } });
      if (tokens) setTokens(res, tokens);
      return res;
    }
    try {
      const access = request.cookies.get(ACCESS_COOKIE)?.value;
      if (access) {
        try {
          await upstream('logout', { access, body: {}, request });
        } catch (error) {
          if (!(error instanceof AuthProxyError) || error.status !== 401) throw error;
          const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
          if (refreshToken) {
            tokens = pickTokens(await upstream('refresh', { body: { refreshToken }, request }));
            await upstream('logout', { access: tokens.accessToken, body: {}, request });
            tokens = undefined;
          }
        }
      } else {
        const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
        if (refreshToken) {
          tokens = pickTokens(await upstream('refresh', { body: { refreshToken }, request }));
          await upstream('logout', { access: tokens.accessToken, body: {}, request });
          tokens = undefined;
        }
      }
    } catch (error) {
      if (!(error instanceof AuthProxyError) || error.status !== 401) throw error;
      tokens = undefined;
    }
    const res = response({ success: true, data: { loggedOut: true } });
    clearCookies(res);
    return res;
  } catch (error) {
    const res =
      error instanceof AuthProxyError
        ? fail(error.status, error.code, error.message)
        : fail(500, 'INTERNAL_ERROR', 'Không thể hoàn thành yêu cầu.');
    if (tokens) setTokens(res, tokens);
    if (error instanceof AuthProxyError && error.status === 401) clearCookies(res);
    return res;
  }
}

/** Fixed allowlist transport; all authorization and role mutations run in Nest. */
export async function handleAccess(
  request: NextRequest,
  segments: string[],
  resource:
    | 'users'
    | 'landlord/listings'
    | 'landlord/media'
    | 'admin/listings'
    | 'admin/services'
    | 'admin/finance'
    | 'tenant/saved'
    | 'communications'
    | 'feedback' = 'users',
) {
  if (
    request.headers.get('x-dwell-auth') !== '1' ||
    request.headers.get('sec-fetch-site') === 'cross-site'
  )
    return fail(403, 'FORBIDDEN', 'Yêu cầu không hợp lệ.');
  if (request.method !== 'GET' && !isTrustedOrigin(request))
    return fail(403, 'FORBIDDEN', 'Nguồn gửi yêu cầu không hợp lệ.');
  const valid =
    (resource === 'admin/finance' &&
      ((request.method === 'GET' && segments.length === 0) ||
        (request.method === 'POST' &&
          segments.length === 1 &&
          ['sessions', 'search-logs'].includes(segments[0])) ||
        (request.method === 'PATCH' && segments.length === 2 && segments[0] === 'sessions'))) ||
    (resource === 'admin/services' &&
      ((request.method === 'GET' && segments.length === 0) ||
        (request.method === 'POST' &&
          (segments.length === 0 || (segments.length === 1 && segments[0] === 'subscriptions'))) ||
        (request.method === 'PATCH' && segments.length === 2 && segments[1] === 'status'))) ||
    (resource === 'feedback' &&
      ((['GET', 'POST'].includes(request.method) && segments.length === 0) ||
        (request.method === 'PATCH' &&
          (segments.length === 1 || (segments.length === 2 && segments[1] === 'admin'))))) ||
    (resource === 'communications' &&
      ((request.method === 'GET' &&
        ((segments.length === 1 && ['conversations', 'appointments'].includes(segments[0])) ||
          (segments.length === 2 && segments[0] === 'admin' && segments[1] === 'appointments') ||
          (segments.length === 2 && segments[0] === 'admin' && segments[1] === 'appointments') ||
          (segments.length === 3 &&
            segments[0] === 'conversations' &&
            segments[2] === 'messages'))) ||
        (request.method === 'POST' &&
          ((segments.length === 1 && segments[0] === 'conversations') ||
            (segments.length === 3 &&
              segments[0] === 'conversations' &&
              ['messages', 'read', 'appointments'].includes(segments[2])))) ||
        (request.method === 'PATCH' &&
          ((segments.length === 2 && segments[0] === 'appointments') ||
            (segments.length === 4 &&
              segments[0] === 'admin' &&
              segments[1] === 'appointments' &&
              segments[3] === 'care'))))) ||
    (resource === 'tenant/saved' &&
      ((request.method === 'GET' && segments.length === 1 && segments[0] === 'listings') ||
        (['PUT', 'DELETE'].includes(request.method) &&
          segments.length === 2 &&
          segments[0] === 'listings'))) ||
    (resource === 'landlord/listings' &&
      request.method === 'POST' &&
      ((segments.length === 1 && segments[0] === 'submissions') ||
        (segments.length === 3 && segments[0] === 'submissions' && segments[2] === 'complete'))) ||
    (resource === 'users'
      ? (request.method === 'GET' &&
          (segments.length === 0 ||
            segments.length === 1 ||
            (segments.length === 2 && segments[1] === 'history'))) ||
        (request.method === 'POST' && segments.length === 1 && segments[0] === 'collaborators') ||
        (['PUT', 'DELETE'].includes(request.method) &&
          segments.length === 3 &&
          segments[1] === 'roles' &&
          ['ADMIN', 'COLLABORATOR'].includes(segments[2])) ||
        (request.method === 'PATCH' && segments.length === 2 && segments[1] === 'status') ||
        (request.method === 'POST' && segments.length === 2 && segments[1] === 'revoke-sessions')
      : resource !== 'tenant/saved' &&
        resource !== 'admin/services' &&
        resource !== 'admin/finance' &&
        ((request.method === 'GET' && segments.length <= 1) ||
          (request.method === 'POST' &&
            segments.length === 0 &&
            resource.startsWith('landlord/')) ||
          (request.method === 'PATCH' &&
            segments.length === 1 &&
            resource === 'landlord/listings') ||
          (request.method === 'POST' &&
            segments.length === 2 &&
            (resource === 'landlord/listings'
              ? ['submit', 'publish', 'archive', 'hide', 'resume', 'copy'].includes(segments[1])
              : resource === 'landlord/media'
                ? segments[1] === 'complete'
                : segments[1] === 'decision'))));
  if (!valid || segments.some((part) => !/^[a-zA-Z0-9-]+$/.test(part)))
    return fail(404, 'NOT_FOUND', 'Không tìm thấy API.');
  const deferRefresh = request.method === 'GET' && request.headers.get('x-dwell-refresh') === '0';
  const bodylessTenantSavedMutation =
    resource === 'tenant/saved' &&
    ['PUT', 'DELETE'].includes(request.method) &&
    segments.length === 2 &&
    segments[0] === 'listings';
  let tokens: AuthTokens | undefined;
  try {
    let body: unknown;
    if (request.method !== 'GET' && !bodylessTenantSavedMutation) {
      if (!request.headers.get('content-type')?.startsWith('application/json'))
        return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'Yêu cầu phải sử dụng JSON.');
      try {
        body = await request.json();
      } catch {
        return fail(400, 'VALIDATION_ERROR', 'JSON không hợp lệ.');
      }
    }
    const resourcePath =
      resource === 'users' ? 'admin/users' : resource === 'communications' ? '' : resource;
    const path = `${resourcePath}${resourcePath && segments.length ? '/' : ''}${segments.join('/')}${request.nextUrl.search}`;
    let access = request.cookies.get(ACCESS_COOKIE)?.value;
    const forward = () =>
      backend(path, { access, method: request.method, body, envelope: true, request });
    let result: unknown;
    try {
      if (!access) throw new AuthProxyError(401, 'UNAUTHORIZED', 'Cần đăng nhập.');
      result = await forward();
    } catch (error) {
      if (!(error instanceof AuthProxyError) || error.status !== 401) throw error;
      if (deferRefresh)
        throw new AuthProxyError(401, 'ACCESS_EXPIRED', 'Cần làm mới phiên đăng nhập.');
      const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
      if (!refreshToken) throw error;
      tokens = pickTokens(await upstream('refresh', { body: { refreshToken }, request }));
      access = tokens.accessToken;
      result = await forward();
    }
    const res = response(
      result,
      resource === 'landlord/listings' &&
        request.method === 'POST' &&
        segments[0] === 'submissions' &&
        segments[2] === 'complete'
        ? 202
        : resource === 'users' && request.method === 'POST' && segments[0] === 'collaborators'
          ? 201
          : 200,
    );
    if (tokens) setTokens(res, tokens);
    return res;
  } catch (error) {
    const res =
      error instanceof AuthProxyError
        ? fail(error.status, error.code, error.message)
        : fail(500, 'INTERNAL_ERROR', 'Không thể hoàn thành yêu cầu.');
    if (tokens) setTokens(res, tokens);
    if (error instanceof AuthProxyError && error.status === 401 && !deferRefresh) clearCookies(res);
    return res;
  }
}
