# Processor and international transfer register

Checked against the code, the Cloudflare account and the Vercel account on 25 December 2026; Supabase account checked 26 December 2026 (organisation on the Pro plan; dashboard project `omnex` in Mumbai). Primary legal source: the UAE legislation portal (uaelegislation.gov.ae). Update this page whenever a provider, a location or an agreement changes.

| Provider | What it does for us | Personal data | Where | Agreement | Status |
|---|---|---|---|---|---|
| Cloudflare (Workers) | Hosts the website and runs the forms | Everything sent through the site passes through it; technical request logs (`observability` is on in `wrangler.jsonc`) | Global network | Cloudflare Data Processing Addendum | **Owners to confirm it is accepted** on the account and record the date |
| Cloudflare D1 (`omnex`) | Stores website requests, the privacy log and the helper usage ledger | Name, email, company, phone, country, part details, VIN, message, hashed network address | Western Europe (`running_in_region: WEUR`) | Same DPA | Transfer outside the UAE: mechanism to document |
| Cloudflare R2 (`omnex-private`) | Stores request attachments | Photos and PDFs customers attach | Eastern Europe (`location: EEUR`) | Same DPA | Transfer outside the UAE: mechanism to document |
| Cloudflare Workers AI | Answers questions typed into Anum | The typed question and the last two turns, with emails and phone numbers masked; not stored by us | Cloudflare network, location not checked | Same DPA | Check Cloudflare's terms on retention of AI inputs |
| Cloudflare Email (`send_email`) | Sends the team an alert for each new request | Reference and request type only | Cloudflare network | Same DPA | Low risk |
| Resend | Fallback for the alert email, only if `RESEND_API_KEY` is set | Reference and request type only | Not checked | Resend DPA | Only if used |
| Supabase (Postgres, Mumbai) | Dashboard database; a copy of website requests, built only when copying is allowed (integrated on `claude/release-integration`) | Copies of requests, plus staff and business records | India (`ap-south-1`) | Supabase DPA | Copying runs only when `OMNEX_COPY_REQUESTS=1` **and** two owners have recorded both the DPA and the transfer assessment in D1 `processor_approvals` (`request_copy_allowed`). None is recorded |
| Vercel (project `omnex-gulf-solutions`) | Preview and production builds made from the same repository on every push | **None found.** Checked 25 December 2026: the project has no environment settings at all, so it has no database, file storage or email connection, and every deployment is behind Vercel sign-in (redirects to Vercel's login). The form cannot save a request there. Outbound connections checked in the code: the only outside services the server calls are Resend, Supabase and Postgres, each needing a setting the Vercel project does not have; the Cloudflare services exist only on Cloudflare | US (`iad1`) | Vercel DPA | Owners to decide whether to remove the project or disconnect it from the repository. Not removed: that needs owner approval |

Not processors (independent services with their own terms): WhatsApp (Meta), the email provider of each customer. Code hosting holds no personal data.

## International transfers
Storing data in Europe or India is a transfer outside the UAE and does not by itself meet the law.
Federal Decree-Law No. 45 of 2021, Articles 22 and 23: transfers outside the UAE need either a country with adequate protection or another permitted route, such as a contract that binds the receiver to the law's standards (Article 23(1)(a)). For each row above that stores data outside the UAE, record which route applies, with the agreement and date, before the pages are approved. A provider's standard contractual clauses help but do not by themselves prove UAE compliance (owner's legal review).

## Not verified
- Cloudflare bot protection: the current Cloudflare login can read the zone but not its security settings. On 25 December 2026 three public pages set no cookies. An owner should open Security, then Bots, in the Cloudflare dashboard and record whether Bot Fight Mode or similar is on. If it is, the privacy page already covers the `__cf_bm` cookie; if it is off, the page can say so.
