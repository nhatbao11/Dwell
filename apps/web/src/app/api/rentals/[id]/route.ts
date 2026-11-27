import { NextRequest, NextResponse } from 'next/server';

/** Forward only the public detail endpoint; visibility remains enforced by the API. */
export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^(?:LST\d{3,}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(id))
    return NextResponse.json(
      { success: false, error: { code: 'LISTING_NOT_FOUND', message: 'Không tìm thấy tin đăng.' } },
      { status: 404 },
    );
  const base = process.env.API_BASE_URL || 'http://127.0.0.1:4000/api/v1';
  try {
    const response = await fetch(`${base.replace(/\/$/, '')}/rentals/${id}`, {
      cache: 'no-store',
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(15_000)]),
    });
    const body: unknown = await response.json();
    return NextResponse.json(body, {
      status: response.status,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'RENTAL_DETAIL_UNAVAILABLE',
          message: 'Tạm thời không tải được thông tin tin đăng.',
        },
      },
      { status: 503 },
    );
  }
}
