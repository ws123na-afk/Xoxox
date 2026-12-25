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
6. The dashboard uses Supabase Postgres (rules live there). Website requests stay in D1 and are copied into Postgres, read only, when a member opens the dashboard.
7. Connect the Worker to Postgres through Hyperdrive (free on the Workers Free plan, 100,000 queries a day). Workers cannot check Supabase's own certificate authority directly, Hyperdrive can. The owner types these, because the connection string holds the password:
   - Download the root certificate from Supabase, Database settings, SSL, and save it as `prod-ca-2021.pem`.
   - `npx wrangler cert upload certificate-authority --ca-cert prod-ca-2021.pem --name supabase-root-2021` and note the id.
   - `npx wrangler hyperdrive create omnex-pg --connection-string="postgres://USER:PASSWORD@HOST:5432/postgres" --ca-certificate-id <CA_ID> --sslmode verify-full --caching-disabled`. Use the direct host; if it cannot be reached (it may be IPv6 only), use the session pooler on port 5432. Never the transaction pooler on 6543, and never turn encryption off.
   - Add `"hyperdrive": [{ "binding": "HYPERDRIVE", "id": "<id>" }]` and `"OMNEX_DB": "hyperdrive"` under vars in `wrangler.jsonc`, build with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` set, and deploy.
   - Outside Cloudflare set `DATABASE_CA` to the same certificate; without it only publicly signed certificates are accepted.
   - In Supabase Authentication, turn off new sign-ups, and add each owner under Users, Add user.
8. The session refresh in `src/proxy.ts` uses OpenNext's experimental Node middleware support. Test login after each OpenNext or Next.js upgrade.
