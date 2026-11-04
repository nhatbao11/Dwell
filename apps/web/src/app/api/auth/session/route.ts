import type { NextRequest } from 'next/server';
import { handleAuth } from '@/lib/auth-proxy';
export function GET(request: NextRequest) {
  return handleAuth(request, 'session');
}
