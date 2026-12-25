# Deployment plan
Free tiers are enough to start; check current limits, and note that Vercel's free plan is for non-commercial use, so a company site may need a paid plan or another host.
1. Create a Supabase project (Frankfurt or Bahrain region if offered). Run every file in `supabase/migrations` in order, then `private/plan.sql` once if you have it. **Never run `supabase/local/00_supabase_shim.sql` there.**
2. Create three users. Link each: `update members set user_id = '<auth id>', display_name = '<name>' where seat = 'A';`
3. Follow SECURITY.md "Before going live".
4. Create the host project, add the variables from `.env.example`, deploy a preview, run the browser checks.
5. Point the domain through Cloudflare, verify the Resend domain, set MAIL_FROM and MAIL_TO.
6. After legal review set `reviewed = true` in `src/content/legal.ts`.

## Cloudflare Workers
The site runs on Workers through OpenNext (`wrangler.jsonc`, `open-next.config.ts`). The Vercel build is unchanged.
1. Set `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` when building, because they are written into the pages.
2. Create the D1 database `omnex` and the R2 bucket `omnex-private`, then `npx wrangler d1 migrations apply omnex --remote`. Public requests, their files and the public catalogue are stored there, not in Postgres.
3. Add `IP_HASH_SALT` (required: the form refuses to save without it), `MAIL_FROM` and `MAIL_TO` with `npx wrangler secret put <NAME>`. Never commit them.
4. Build with `NEXT_PUBLIC_SITE_URL=https://omnexgulf.com` and `npm run cf:deploy`. The routes in `wrangler.jsonc` attach the domain and www; www, http and workers.dev then forward to it. A build with any other address makes the forms refuse requests from the domain.
5. Do not move the domain before the form saves a request and the alert email arrives. Turn on Email Routing for the domain first, keep any existing mail records, and verify the destination address.
6. The dashboard still needs Supabase and Postgres. Until it is ported to D1, /login says it is not connected, and requests are read in the Cloudflare console.
7. If Postgres is used from Workers, the certificate is checked. If the pooler is refused, use Hyperdrive; do not turn encryption off.
8. The session refresh in `src/proxy.ts` uses OpenNext's experimental Node middleware support. Test login after each OpenNext or Next.js upgrade.
