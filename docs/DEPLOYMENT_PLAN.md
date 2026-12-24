# Deployment plan
Nothing is deployed. Free tiers are enough to start; check current limits, and note that Vercel's free plan is for non-commercial use, so a company site may need a paid plan or another host.
1. Create a Supabase project (Frankfurt or Bahrain region if offered). Run the three migrations in order, then `private/plan.sql` once if you have it. **Never run `supabase/local/00_supabase_shim.sql` there.**
2. Create three users. Link each: `update members set user_id = '<auth id>', display_name = '<name>' where seat = 'A';`
3. Follow SECURITY.md "Before going live".
4. Create the host project, add the variables from `.env.example`, deploy a preview, run the browser checks.
5. Point the domain through Cloudflare, verify the Resend domain, set MAIL_FROM and MAIL_TO.
6. After legal review set `reviewed = true` in `src/content/legal.ts`.
