# OMNEX platform: read this first
Public bilingual website and private company dashboard for OMNEX Gulf Solutions F.Z.C. Status lives in docs/IMPLEMENTATION_TRACKER.md; update it in the same change as the code.

## Run
`npm i`, `npm run dev`, open http://localhost:3000. Local mode uses a real Postgres engine in `.data/` with the production migrations, and a seat picker at /login. Delete `.data/` to reset. Before finishing: `npm run typecheck && npm test && npm run build`.

## Rules
- Never remove working features or edit an applied migration. Add a new numbered file in `supabase/migrations`.
- This repository may be public. Planning data, targets and shareholder matters live in `private/` and `.env.local`, which Git ignores. Never commit them.
- Business rules (votes, approvals, evidence) belong in SQL triggers, with a test in `tests/rules.test.ts`. UI checks are a convenience only.
- Never fabricate compatibility, prices, stock, customers, offices, certifications or dealerships. Unknown facts stay empty and hidden.
- No shareholder names, shares or finances on public pages.
- Payments and marketplace transactions stay off until the owners approve in writing.
- Every public string is `T(en, ar)`. Use logical CSS (start/end), never left/right.
- Respect reduced motion. No 3D trucks, toy models, glow or neon. Read `.claude/skills/omnex-design` before any visual change.
- Disclose every improvement you make to existing code. Prefer free tiers. No em dashes in copy.

## Map
`src/content` copy and catalogue structure. `src/views` page bodies. `src/components/Film.tsx` the opening film. `src/lib/db.ts` database access by actor. `src/lib/resources.ts` one definition per dashboard module: list, form, validation and SQL come from it. `src/app/(internal)` dashboard. `preview/` static design preview.
