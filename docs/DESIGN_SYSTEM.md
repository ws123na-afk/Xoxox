# Design system: Convergence
The owners' logo is two arrows that meet at a diamond. The site is built from that shape. Tokens: `src/app/(site)/[locale]/industrial.css` (public site), `src/app/(internal)/office.css` (dashboard) and `src/app/globals.css` (shared).

| Token | Light (default) | `.night` panels | Dark switch |
|---|---|---|---|
| bg | #F5F7FA | #0B192F | #081326 |
| surface | #E8EDF3 | #13243F | #101E37 |
| ink | #0B192F | #F5F7FA | #F5F7FA |
| soft (secondary text) | #4D5A70 | #AAB7CB | #AAB7CB |
| accent-fill (buttons, white text) | #0067DF | #0067DF | #0067DF |
| accent-text (links) | #005DCC | #68B1FF | #68B1FF |

- **Blue** means "you can act here". #0077FF is the logo blue; #0067DF is one step darker so white text passes contrast.
- **Teal** #00B8A9 belongs to the logo, the final call, the suppliers panel (navy text on it) and confirmed items in the dashboard. Never text.
- **Photographs** keep their natural colour, slightly softened and lifted by `--pic-tone`, and are blended onto a blue base (`--pic-base` #0E3566), so their black areas turn blue. Overlays cover only what the words need. On phones the words sit below the photograph. No near-black blocks.
- **Deep blue sections (`.night`)** use #0E3566, the blue under the photographs. Navy #0B192F is for text and for the page in dark mode.
- **Dashboard:** white panels on #EEF2F7, deep blue sidebar, one bright blue lead panel per page. Item states: teal confirmed, navy (white in dark mode) waiting for confirmation, blue being worked on, red blocked, grey blue not started. Always with a legend or a word.
- **Type:** Sora for headings, Geist for text, IBM Plex Sans Arabic for Arabic with taller lines and no tight spacing.
- **Logo:** `Wordmark` in `Mark.tsx`; the B icon is `src/app/icon.svg` and `apple-icon.png`.
- **Activities:** three groups as ruled rows, never a card grid. Every service shows a real photograph, and AI is always shown by a working robot. Sources are in `docs/PHOTO_CREDITS.md`. No generated pictures.
- **Shape:** 4 px corners on controls and panels.
- **Not used:** glow, neon, gradient backgrounds, small labels above headings, icon rows, 3D models, arrows on every link.
- **Copy:** name the thing and the next step in plain words. No slogans, no invented claims.
- **Touch:** controls at least 44 px high.
