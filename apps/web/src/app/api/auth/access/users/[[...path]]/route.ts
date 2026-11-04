import type { NextRequest } from 'next/server';
import { handleAccess } from '@/lib/auth-proxy';
async function handle(request: NextRequest, context: { params: Promise<{ path?: string[] }> }) {
  return handleAccess(request, (await context.params).path || []);
}
export { handle as GET, handle as PUT, handle as DELETE, handle as PATCH, handle as POST };
