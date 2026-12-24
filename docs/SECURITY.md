# Security
- Deny by default. RLS on every table; anon can read only the published catalogue view.
- Individual accounts. Signed-in people who are not members see nothing.
- Prepare and approve are separated in the database, not only on screen.
- Append-only audit log, written by trigger.
- Uploads: signature check, 10 MB, random names, private storage, download only through a member check, sandboxed.
- Network addresses are stored only as a keyed hash.

## Before going live
1. Turn off public sign-up in Supabase Auth and require TOTP two-factor for the three accounts.
2. Create a private storage bucket named `private`.
3. In Supabase API settings remove `public` from the exposed schemas. The app does not use the REST API.
4. Set a random `IP_HASH_SALT`. Production sends a Content Security Policy that allows only this site's own address; extend it in `next.config.ts` before adding analytics or any outside script.
5. Turn on daily backups and test one restore. The free tier may not include them.
6. Never store bank logins, card data or passwords in the dashboard.
