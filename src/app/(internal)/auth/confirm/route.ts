import { NextResponse, type NextRequest } from 'next/server';
import { signInReady, supabase } from '@/lib/auth';
export const dynamic = 'force-dynamic';
/** The password reset email links here (Supabase template: {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery). The link signs the person in with their password step only; the authenticator code is still asked for before anything opens. */
export async function GET(req: NextRequest) {
  const u = req.nextUrl; const token = u.searchParams.get('token_hash') ?? '', type = u.searchParams.get('type'); const to = (p: string) => NextResponse.redirect(new URL(p, u.origin), 303);
  const code = u.searchParams.get('code') ?? ''; if (!signInReady) return to('/login/forgot?bad=1'); const sb = await supabase();
  if (/^[A-Za-z0-9_-]{10,200}$/.test(code)) { const { error } = await sb.auth.exchangeCodeForSession(code); return to(error ? '/login/forgot?bad=1' : '/login?reset=1'); } // the default email template
  if (type !== 'recovery' || !/^[A-Za-z0-9_-]{10,200}$/.test(token)) return to('/login/forgot?bad=1');
  const { error } = await sb.auth.verifyOtp({ type: 'recovery', token_hash: token }); return to(error ? '/login/forgot?bad=1' : '/login?reset=1');
}
