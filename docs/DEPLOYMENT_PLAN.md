# Deployment plan
Free tiers are enough to start; check current limits, and note that Vercel's free plan is for non-commercial use, so a company site may need a paid plan or another host.
1. Create a Supabase project (Frankfurt or Bahrain region if offered). Run the three migrations in order, then `private/plan.sql` once if you have it. **Never run `supabase/local/00_supabase_shim.sql` there.**
2. Create three users. Link each: `update members set user_id = '<auth id>', display_name = '<name>' where seat = 'A';`
3. Follow SECURITY.md "Before going live".
4. Create the host project, add the variables from `.env.example`, deploy a preview, run the browser checks.
5. Point the domain through Cloudflare, verify the Resend domain, set MAIL_FROM and MAIL_TO.
6. After legal review set `reviewed = true` in `src/content/legal.ts`.

## Cloudflare Workers
The site runs on Workers through OpenNext (`wrangler.jsonc`, `open-next.config.ts`). The Vercel build is unchanged.
1. Set `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` when building, because they are written into the pages.
2. Add `DATABASE_URL`, `SUPABASE_SECRET_KEY`, `IP_HASH_SALT` and `RESEND_API_KEY` with `npx wrangler secret put <NAME>`. Never commit them.
3. `npm run cf:deploy`, check the workers.dev address, then attach the domain.
4. Without a database the public pages work, but the form, the catalogue search and the dashboard do not. Do not move the domain before the form saves a request.
5. Workers check the database certificate. If the pooler is refused, use Hyperdrive; do not turn encryption off.
6. The session refresh in `src/proxy.ts` uses OpenNext's experimental Node middleware support. Test login after each OpenNext or Next.js upgrade.
