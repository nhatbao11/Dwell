import type { NextRequest } from 'next/server';
import { handleAuth } from '@/lib/auth-proxy';

export function POST(request: NextRequest) {
  return handleAuth(request, 'websocket-ticket');
}
