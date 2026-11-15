import { NextRequest, NextResponse } from 'next/server';

const allowed = new Set([
  'q',
  'address',
  'province',
  'ward',
  'latitude',
  'longitude',
  'radiusKm',
  'page',
  'limit',
  'sort',
  'minPrice',
  'maxPrice',
  'minArea',
  'maxArea',
  'types',
  'amenities',
]);

export async function GET(request: NextRequest) {
  const base = process.env.API_BASE_URL || 'http://127.0.0.1:4000/api/v1';
  const mode = request.nextUrl.searchParams.get('mode');
  const path =
    mode === 'address'
      ? '/rentals/address-location'
      : mode === 'reverse'
        ? '/rentals/reverse-location'
        : mode === 'locations'
          ? '/rentals/workplace-locations'
          : '/rentals';
  const params = new URLSearchParams();
  for (const [key, value] of request.nextUrl.searchParams) {
    if (allowed.has(key)) params.append(key, value);
  }
  try {
    const response = await fetch(`${base.replace(/\/$/, '')}${path}?${params}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    });
    const body: unknown = await response.json();
    return NextResponse.json(body, { status: response.status });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'WORKPLACE_SEARCH_UNAVAILABLE', message: 'Tạm thời chưa thể tìm vị trí.' },
      },
      { status: 503 },
    );
  }
}
