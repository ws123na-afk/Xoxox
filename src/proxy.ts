import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { SESSION } from '@/lib/session';
/** Keeps Supabase sessions fresh for the private area. Access itself is checked again on every page and query. */
export async function proxy(req: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY; let res = NextResponse.next({ request: req }); if (!url || !key) return res;
  const sb = createServerClient(url, key, { cookieOptions: SESSION, cookies: { getAll: () => req.cookies.getAll(), setAll: (all) => { all.forEach(({ name, value }) => req.cookies.set(name, value)); res = NextResponse.next({ request: req }); all.forEach(({ name, value, options }) => res.cookies.set(name, value, options)); } } });
  await sb.auth.getUser(); return res;
}
export const config = { matcher: ['/dashboard/:path*', '/login'] };
