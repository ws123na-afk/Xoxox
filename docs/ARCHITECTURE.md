# Architecture
Next.js 16 App Router, TypeScript, Tailwind 4. Public pages are static in `/en` and `/ar`. `/dashboard` renders on request and is never cached.

**Database access:** `tx(actor, fn)` in `lib/db.ts` opens a transaction and switches to the `anon` or `authenticated` role with the person's id, so row-level security applies to every query. `system` is used only by the enquiry endpoint.
**Two modes, same SQL:** local mode (`OMNEX_LOCAL=1`, no `DATABASE_URL`) runs PGlite; otherwise Supabase Postgres. The local seat picker cannot run when `DATABASE_URL` is set.
**Dashboard modules:** described once in `lib/resources.ts`. Column names come only from that file, values are always parameters.
**Enquiry flow:** origin check, honeypot, field validation, file signature check, limit of 6 per hour per connection, private storage, transaction, email alert without customer details.
