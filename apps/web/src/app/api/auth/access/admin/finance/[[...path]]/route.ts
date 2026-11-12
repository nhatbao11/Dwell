import { NextRequest } from 'next/server';
import { handleAccess } from '@/lib/auth-proxy';

type Context = { params: Promise<{ path?: string[] }> };
const run = async (request: NextRequest, { params }: Context) =>
  handleAccess(request, (await params).path || [], 'admin/finance');

export const GET = run;
export const POST = run;
export const PATCH = run;
