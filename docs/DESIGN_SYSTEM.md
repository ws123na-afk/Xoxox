# Design system
Built to the landing-page-design skill in `.claude/skills` (owner's decision, 24 December 2026). Tokens live in `src/app/globals.css`.
| Token | Light (default) | Dark switch | `.night` panels |
|---|---|---|---|
| bg | #FFFFFF | #000000 | #181818 |
| surface (cards) | #F5F5F5 | #181818 | #272727 |
| ink | #000000 | #FFFFFF | #FFFFFF |
| accent-fill (buttons) | #1668EC | #1668EC | #1668EC |

- **Type:** Manrope only. IBM Plex Sans Arabic for Arabic, because Manrope has no Arabic letters. Geist only inside the logo. Steps: 12, 14, 16, 18, 20, 24, 30, 36, 48, 60 px.
- **Page titles:** black to grey gradient on the text (`grad`). Backgrounds are always flat.
- **Spacing:** 2, 4, 8, 12, 16, 24, 32, 40, 48, 64, 80, 96 px.
- **Shape:** cards 16 or 24 px, buttons and fields 12 px, inner items 8 px. No borders on one side of a card.
- **Icons:** Phosphor.
- **Motion:** `cubic-bezier(.22, 1, .36, 1)`. Sections rise once, tagline words light up in order, menu links arrive one by one.
- **Menu:** floating, blurred, sized to its content. Full height panel on phones.
- **One primary action:** Get a quotation. The number box in the hero and at the end opens the quotation form with the number filled in.
- **Home order:** hero with four labelled tabs, assurances, ten activities, how it works (two tracks), parts explorer, mixer story, tyre board, map, FAQ, final call.
- **Activities:** always listed in three groups (Trading, Services, Ecommerce) as ruled rows, never as a card grid. Each has one line drawing in `Figures.tsx`; orange marks the point of it. On wide screens the dark board beside the list redraws for the row under the pointer or keyboard.
- **Forms:** two steps, request then details. Contact and partner forms stay on one step.
- **Public site theme:** `industrial.css` overrides the tokens above with Geist, orange and 7 px corners.

## Where the skill is not followed, and why
- Arabic keeps taller lines and its own font.
- Buttons stay at least 44 px high for thumbs.
- Part numbers and product codes keep their hyphens.
- Proof is our own rules. There are no customers, logos or numbers to show yet, and none are invented.
- Machine drawings draw their lines in, which is not a move or a fade.
- **Inner pages:** open with `Hero` in `src/views/index.tsx`. Pass a figure only when one drawing stands for the whole page. List content as ruled rows, not cards.
