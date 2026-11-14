import type { ApiResponse, TenantSavedListing } from '@dwell/types';

export interface TenantSavedPage {
  listings: TenantSavedListing[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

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
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    signal?: AbortSignal;
  } = {},
): Promise<{
  data: T;
  meta?: { page: number; limit: number; total: number; totalPages: number };
}> {
  let response: Response;
  try {
    response = await fetch(`/api/auth/access/tenant/saved/${path}`, {
      method: options.method || 'GET',
      signal: options.signal,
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
  return { data: envelope.data, meta: envelope.meta };
}

export async function loadTenantSaved(
  page = 1,
  limit = 12,
  signal?: AbortSignal,
): Promise<TenantSavedPage> {
  const response = await request<TenantSavedListing[]>(`listings?page=${page}&limit=${limit}`, {
    signal,
  });
  return {
    listings: response.data,
    page: response.meta?.page || page,
    limit: response.meta?.limit || limit,
    total: response.meta?.total || 0,
    totalPages: response.meta?.totalPages || 0,
  };
}

export function putSavedListing(id: string) {
  return request<{ listingId: string; savedAt: string }>(`listings/${id}`, { method: 'PUT' });
}

export function deleteSavedListing(id: string) {
  return request<{ listingId: string; saved: false }>(`listings/${id}`, { method: 'DELETE' });
}
