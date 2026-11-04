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
async function backend(
  path: string,
  options: { body?: unknown; access?: string; method?: string; envelope?: boolean } = {},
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
      res.status >= 500
        ? 'Dịch vụ đăng nhập tạm thời gián đoạn.'
        : envelope.error?.message || 'Không thể hoàn thành yêu cầu.',
    );
  return options.envelope ? envelope : envelope.data;
}
function upstream(path: string, options: { body?: unknown; access?: string } = {}) {
  return backend(`auth/${path}`, options);
}
async function authenticated(request: NextRequest) {
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  if (access) {
    try {
      return { user: pickUser(await upstream('me', { access })), access, tokens: undefined };
    } catch (error) {
      if (!(error instanceof AuthProxyError) || error.status !== 401) throw error;
    }
  }
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (!refreshToken)
    throw new AuthProxyError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập để tiếp tục.');
  const tokens = pickTokens(await upstream('refresh', { body: { refreshToken } }));
  return {
    user: pickUser(await upstream('me', { access: tokens.accessToken })),
    access: tokens.accessToken,
    tokens,
  };
}

/** Cookie transport only. Validation, credentials, roles and token rotation stay in Nest. */
export async function handleAuth(
  request: NextRequest,
  action: 'login' | 'register' | 'session' | 'logout' | 'forgot-password' | 'reset-password',
) {
  // Custom header prevents cross-site form/navigation requests; POST also checks Origin.
  if (
    request.headers.get('x-dwell-auth') !== '1' ||
    request.headers.get('sec-fetch-site') === 'cross-site'
  )
    return fail(403, 'FORBIDDEN', 'Yêu cầu không hợp lệ.');
  if (request.method === 'POST' && request.headers.get('origin') !== request.nextUrl.origin)
    return fail(403, 'FORBIDDEN', 'Nguồn gửi yêu cầu không hợp lệ.');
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
      const result = await upstream(action, { body });
      if (action === 'forgot-password') return response({ success: true, data: result }, 202);
      if (action === 'reset-password') {
        const res = response({ success: true, data: result });
        clearCookies(res);
        return res;
      }
      if (action === 'register') return response({ success: true, data: pickUser(result) }, 201);
      const tokens = pickTokens(result);
      const user = pickUser((result as Record<string, unknown>).user);
      const res = response({ success: true, data: user });
      setTokens(res, tokens);
      return res;
    }
    if (action === 'session') {
      const current = await authenticated(request);
      const res = response({ success: true, data: current.user });
      if (current.tokens) setTokens(res, current.tokens);
      return res;
    }
    try {
      const access = request.cookies.get(ACCESS_COOKIE)?.value;
      if (access) {
        try {
          await upstream('logout', { access, body: {} });
        } catch (error) {
          if (!(error instanceof AuthProxyError) || error.status !== 401) throw error;
          const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
          if (refreshToken) {
            const tokens = pickTokens(await upstream('refresh', { body: { refreshToken } }));
            await upstream('logout', { access: tokens.accessToken, body: {} });
          }
        }
      } else {
        const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
        if (refreshToken) {
          const tokens = pickTokens(await upstream('refresh', { body: { refreshToken } }));
          await upstream('logout', { access: tokens.accessToken, body: {} });
        }
      }
    } catch (error) {
      if (!(error instanceof AuthProxyError) || error.status !== 401) throw error;
    }
    const res = response({ success: true, data: { loggedOut: true } });
    clearCookies(res);
    return res;
  } catch (error) {
    const res =
      error instanceof AuthProxyError
        ? fail(error.status, error.code, error.message)
        : fail(500, 'INTERNAL_ERROR', 'Không thể hoàn thành yêu cầu.');
    if (error instanceof AuthProxyError && error.status === 401) clearCookies(res);
    return res;
  }
}

/** Fixed allowlist transport; all authorization and role mutations run in Nest. */
export async function handleAccess(request: NextRequest, segments: string[]) {
  if (
    request.headers.get('x-dwell-auth') !== '1' ||
    request.headers.get('sec-fetch-site') === 'cross-site'
  )
    return fail(403, 'FORBIDDEN', 'Yêu cầu không hợp lệ.');
  if (request.method !== 'GET' && request.headers.get('origin') !== request.nextUrl.origin)
    return fail(403, 'FORBIDDEN', 'Nguồn gửi yêu cầu không hợp lệ.');
  const valid =
    (request.method === 'GET' &&
      (segments.length === 0 ||
        segments.length === 1 ||
        (segments.length === 2 && segments[1] === 'history'))) ||
    (['PUT', 'DELETE'].includes(request.method) &&
      segments.length === 3 &&
      segments[1] === 'roles' &&
      ['ADMIN', 'COLLABORATOR'].includes(segments[2])) ||
    (request.method === 'PATCH' && segments.length === 2 && segments[1] === 'status') ||
    (request.method === 'POST' && segments.length === 2 && segments[1] === 'revoke-sessions');
  if (!valid || segments.some((part) => !/^[a-zA-Z0-9-]+$/.test(part)))
    return fail(404, 'NOT_FOUND', 'Không tìm thấy API.');
  let tokens: AuthTokens | undefined;
  try {
    let body: unknown;
    if (request.method !== 'GET') {
      if (!request.headers.get('content-type')?.startsWith('application/json'))
        return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'Yêu cầu phải sử dụng JSON.');
      try {
        body = await request.json();
      } catch {
        return fail(400, 'VALIDATION_ERROR', 'JSON không hợp lệ.');
      }
    }
    const path = `admin/users${segments.length ? '/' + segments.join('/') : ''}${request.nextUrl.search}`;
    let access = request.cookies.get(ACCESS_COOKIE)?.value;
    const forward = () => backend(path, { access, method: request.method, body, envelope: true });
    let result: unknown;
    try {
      if (!access) throw new AuthProxyError(401, 'UNAUTHORIZED', 'Cần đăng nhập.');
      result = await forward();
    } catch (error) {
      if (!(error instanceof AuthProxyError) || error.status !== 401) throw error;
      const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
      if (!refreshToken) throw error;
      tokens = pickTokens(await upstream('refresh', { body: { refreshToken } }));
      access = tokens.accessToken;
      result = await forward();
    }
    const res = response(result);
    if (tokens) setTokens(res, tokens);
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
