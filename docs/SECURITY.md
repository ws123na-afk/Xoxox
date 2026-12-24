# Security
- Deny by default. RLS on every table; anon can read only the published catalogue view.
- Individual accounts. Signed-in people who are not members see nothing.
- Prepare and approve are separated in the database, not only on screen.
- A password alone opens nothing. Each account also needs a code from an authenticator app (`userId` in `src/lib/auth.ts`).
- Raising the spending limit needs an approved decision by all three. One decision covers its amount once.
- Known limit: a large purchase split into several small entries is not detected. Check the ledger at the monthly review.
- Append-only audit log, written by trigger.
- Uploads: signature check, 10 MB, random names, private storage, download only through a member check, sandboxed.
- Network addresses are stored only as a keyed hash.

## Before going live
1. Turn off public sign-up in Supabase Auth and turn on TOTP in Multi-Factor settings. Each owner signs in and sets up their phone on the day the account is made, because the first person to sign in with a password sets the phone.
2. Create a private storage bucket named `private`.
3. In Supabase API settings remove `public` from the exposed schemas. The app does not use the REST API.
4. Set a random `IP_HASH_SALT`. Production sends a Content Security Policy that allows only this site's own address; extend it in `next.config.ts` before adding analytics or any outside script.
5. Turn on daily backups and test one restore. The free tier may not include them.
6. Never store bank logins, card data or passwords in the dashboard.
