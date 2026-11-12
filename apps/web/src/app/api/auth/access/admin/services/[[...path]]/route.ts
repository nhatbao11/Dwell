import type { NextRequest } from 'next/server';
import { handleAccess } from '@/lib/auth-proxy';

type Context = { params: Promise<{ path?: string[] }> };
async function run(request: NextRequest, context: Context) {
  return handleAccess(request, (await context.params).path || [], 'admin/services');
}
export const GET = run;
export const POST = run;
export const PATCH = run;
