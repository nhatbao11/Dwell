import 'server-only';

export class RentalDataError extends Error {
  constructor(readonly code: 'UNAVAILABLE' | 'NOT_FOUND' | 'INVALID_RESPONSE') {
    super(code === 'NOT_FOUND' ? 'Không tìm thấy tin đăng.' : 'Tạm thời không tải được tin đăng.');
    this.name = 'RentalDataError';
  }
}

/** Keep transport failures separate from an empty catalogue and programming errors. */
export async function rentalApi<T>(
  path: string,
): Promise<{ data: T; meta?: { total: number; totalPages: number } }> {
  const base = process.env.API_BASE_URL || 'http://127.0.0.1:4000/api/v1';
  let response: Response;
  try {
    response = await fetch(`${base.replace(/\/$/, '')}/rentals${path}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
  } catch (error) {
    if (
      error instanceof TypeError ||
      (error instanceof DOMException && ['AbortError', 'TimeoutError'].includes(error.name))
    ) {
      throw new RentalDataError('UNAVAILABLE');
    }
    throw error;
  }
  if (response.status === 404) throw new RentalDataError('NOT_FOUND');
  if (!response.ok) throw new RentalDataError('UNAVAILABLE');
  let body: unknown;
  try {
    body = await response.json();
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof TypeError || error instanceof DOMException)
      throw new RentalDataError('INVALID_RESPONSE');
    throw error;
  }
  if (
    !body ||
    typeof body !== 'object' ||
    !('success' in body) ||
    body.success !== true ||
    !('data' in body) ||
    body.data === undefined ||
    body.data === null
  )
    throw new RentalDataError('INVALID_RESPONSE');
  return body as { data: T; meta?: { total: number; totalPages: number } };
}
