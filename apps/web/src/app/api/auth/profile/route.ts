import type { NextRequest } from 'next/server';
import { handleAuth } from '@/lib/auth-proxy';

export function PATCH(request: NextRequest) {
  return handleAuth(request, 'profile');
}

export function POST(request: NextRequest) {
  return handleAuth(request, 'profile');
}
