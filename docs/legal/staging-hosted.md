# Hosted staging

Approved by the owner on 26 December 2026. It is kept apart from production: its own Worker, D1 database, R2 bucket and Supabase project. It holds test data only and has no custom domain, no email and no AI.

| Part | Name | State |
|---|---|---|
| Worker | `omnex-staging`, at https://omnex-staging.ws123na.workers.dev | Config `wrangler.staging.jsonc` and `npm run cf:staging`, committed once the Hyperdrive binding is in. Built with the staging addresses; a dry-run deploy shows only staging bindings. Not deployed yet |
| D1 | `omnex-staging` (`b60a3433-…`) | Migrations 0001 to 0005 applied |
| R2 | `omnex-staging` | Empty |
| Supabase | `omnex-staging` (`juzfingcjampntfpuipa`, Mumbai, Pro organisation, billed) | Migrations 0001 to 0013 applied (45 tables); seats A, B and C not linked yet |
| Hyperdrive | `omnex-staging-pg` | The owner creates it (step 3) |

Security advisor: six views are flagged "security definer".
- Five are deliberate security barrier views that return rows only to members, or for margins only to shareholders (`0009_inventory_margins.sql`). Staging checks this with seat C.
- The sixth, `public.catalogue` (`0001_core.sql`), is public on purpose. It has no member check and gives anyone published, unarchived parts with their id, name, part number, maker, grade, category, fitment and specification only: no cost, price or stock. Staging checks with the publishable key alone that it returns only those columns and never an unpublished part.

## Owner steps (they need the owner's own passwords)
1. **Supabase, omnex-staging, Authentication:**
   - Turn off new sign-ups.
   - Set the Site URL to `https://omnex-staging.ws123na.workers.dev`, and add the same address with `/**` as a redirect URL.
   - Keep TOTP two-step codes on.
2. **Authentication, Users, Add user, three times:** one test user each for seats A, B and C, with "auto confirm" ticked. Use test addresses and new passwords that are not used anywhere else. Send the assistant the three addresses and which seat each is for, never the passwords.
3. **Database password, Hyperdrive and secrets.** Use the dashboards and hidden prompts, so no password goes into a command line or shell history:
   - In Supabase, Settings, Database, reset the database password and download the SSL certificate.
   - In Cloudflare, Storage & Databases, Hyperdrive, Create configuration:
     - Name: `omnex-staging-pg`.
     - Host: `db.juzfingcjampntfpuipa.supabase.co`, port 5432, database `postgres`, user `postgres`, plus the new password. If the host cannot be reached, use the session pooler host and user (port 5432) from Supabase's Connect dialog. Never use port 6543.
     - Caching off.
     - Certificate check "verify-full", with the downloaded certificate.
   - Send the assistant the Hyperdrive id. The id is not a secret.
   - Set the staging secrets:
     ```bash
     openssl rand -base64 48 | npx wrangler secret put IP_HASH_SALT --name omnex-staging
     ```
     ```bash
     npx wrangler secret put SUPABASE_SECRET_KEY --name omnex-staging
     ```
     - The first command makes a long random salt and stores it without showing it, because it protects the hashed network addresses.
     - The second asks for the staging project's secret key (Supabase, Settings, API keys) without showing it. The key is needed only for the two-shareholder reset of a lost two-step code.
4. **Two-step codes:** after the first sign-in on staging, each seat sets up its code in an authenticator app. The assistant cannot do this step.

## Then the assistant
- Link the seats.
- Add the Hyperdrive binding (`HYPERDRIVE`, with the id) and `OMNEX_DB=hyperdrive` to `wrangler.staging.jsonc`.
- Build and deploy only `omnex-staging`:
  ```bash
  NEXT_PUBLIC_SITE_URL=https://omnex-staging.ws123na.workers.dev NEXT_PUBLIC_SUPABASE_URL=https://juzfingcjampntfpuipa.supabase.co NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="$STAGING_PUBLISHABLE_KEY" npm run cf:staging
  ```
  Set `STAGING_PUBLISHABLE_KEY` to the staging project's publishable key first (Supabase, Settings, API keys). It is public by design, because it is written into every page, but it is kept out of the repository.
- Run the tests in the release checklist, row 12b.
- Delete everything when staging is no longer needed: Supabase project, D1, R2, Worker and Hyperdrive.
