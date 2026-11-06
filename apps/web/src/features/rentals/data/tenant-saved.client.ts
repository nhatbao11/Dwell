import type {
  ApiResponse,
  CreateTenantSavedSearch,
  TenantSavedListing,
  TenantSavedSearch,
} from '@dwell/types';

export class TenantSavedRequestError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function request<T>(
  path: string,
  options: { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: unknown } = {},
): Promise<{ data: T; total: number }> {
  let response: Response;
  try {
    response = await fetch(`/api/auth/access/tenant/saved/${path}`, {
      method: options.method || 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: {
        'X-Dwell-Auth': '1',
        ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
    });
  } catch {
    throw new TenantSavedRequestError(
      'NETWORK_ERROR',
      'Không thể kết nối để đồng bộ mục đã lưu.',
      0,
    );
  }
  let envelope: ApiResponse<T>;
  try {
    envelope = await response.json();
  } catch {
    throw new TenantSavedRequestError(
      'INVALID_RESPONSE',
      'Dịch vụ lưu tin phản hồi không hợp lệ.',
      response.status,
    );
  }
  if (!response.ok || !envelope.success || envelope.data === undefined)
    throw new TenantSavedRequestError(
      envelope.error?.code || 'SAVED_ITEMS_ERROR',
      envelope.error?.message || 'Không thể cập nhật mục đã lưu.',
      response.status,
    );
  return { data: envelope.data, total: envelope.meta?.total || 0 };
}

export async function loadTenantSaved(): Promise<{
  listings: TenantSavedListing[];
  searches: TenantSavedSearch[];
}> {
  const [listings, searches] = await Promise.all([
    request<TenantSavedListing[]>('listings?limit=50'),
    request<TenantSavedSearch[]>('searches?limit=50'),
  ]);
  return { listings: listings.data, searches: searches.data };
}

export function putSavedListing(id: string) {
  return request<{ listingId: string; savedAt: string }>(`listings/${id}`, { method: 'PUT' });
}

export function deleteSavedListing(id: string) {
  return request<{ listingId: string; saved: false }>(`listings/${id}`, { method: 'DELETE' });
}

export function postSavedSearch(input: CreateTenantSavedSearch) {
  return request<TenantSavedSearch>('searches', { method: 'POST', body: input });
}

export function patchSavedSearch(id: string, notificationsEnabled: boolean) {
  return request<{ id: string; notificationsEnabled: boolean }>(`searches/${id}`, {
    method: 'PATCH',
    body: { notificationsEnabled },
  });
}

export function deleteSavedSearch(id: string) {
  return request<{ id: string; saved: false }>(`searches/${id}`, { method: 'DELETE' });
}
