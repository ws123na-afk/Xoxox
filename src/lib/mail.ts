import 'server-only';
import { Resend } from 'resend';
import { bindings } from './cloudflare';
/** Tells the team a request arrived. Carries no customer details; those stay behind the login. Does nothing until the keys are set. */
export async function notifyEnquiry(reference: string, kind: string) {
  const { RESEND_API_KEY: k, MAIL_FROM: from, MAIL_TO: to, NEXT_PUBLIC_SITE_URL: site } = process.env; if (!from || !to) return;
  const subject = `New ${kind} request ${reference}`, text = `A new request is waiting.\n\n${reference}\n${site}/dashboard/enquiries`; const cf = bindings()?.EMAIL;
  if (cf) { for (const one of to.split(',')) await cf.send({ from, to: one.trim(), subject, text }); return; }
  if (!k) return; const { error } = await new Resend(k).emails.send({ from, to: to.split(','), subject, text }); if (error) throw error;
}
