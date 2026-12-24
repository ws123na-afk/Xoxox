import 'server-only';
import { Resend } from 'resend';
/** Tells the team a request arrived. Carries no customer details; those stay behind the login. Does nothing until the keys are set. */
export async function notifyEnquiry(reference: string, kind: string) {
  const { RESEND_API_KEY: k, MAIL_FROM: from, MAIL_TO: to, NEXT_PUBLIC_SITE_URL: site } = process.env; if (!k || !from || !to) return;
  const { error } = await new Resend(k).emails.send({ from, to: to.split(','), subject: `New ${kind} request ${reference}`, text: `A new request is waiting in the dashboard.\n\n${reference}\n${site}/dashboard/enquiries` }); if (error) throw error;
}
