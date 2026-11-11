import { NextRequest, NextResponse } from 'next/server';

const allowed = new Set([
  'page',
  'limit',
  'sort',
  'province',
  'ward',
  'district',
  'propertyType',
  'typeLabel',
  'minPrice',
  'maxPrice',
  'minArea',
  'maxArea',
  'types',
  'amenities',
  'furnishing',
  'bedrooms',
  'availableBy',
]);

export async function GET(request: NextRequest) {
  const base = process.env.API_BASE_URL || 'http://127.0.0.1:4000/api/v1';
  const params = new URLSearchParams();
  for (const [key, value] of request.nextUrl.searchParams) {
    if (allowed.has(key)) params.append(key, value);
  }
  if (!params.has('limit')) {
    params.set('limit', '9');
  }
  try {
    const response = await fetch(`${base.replace(/\/$/, '')}/rentals?${params.toString()}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    });
    const body: unknown = await response.json();
    return NextResponse.json(body, { status: response.status });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'RENTAL_SEARCH_UNAVAILABLE', message: 'Tạm thời không tải được tin đăng.' },
      },
      { status: 503 },
    );
  }
}
